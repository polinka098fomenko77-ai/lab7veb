const path = require('path');
const express = require('express');
const repo = require('../itemsRepo');
const { HttpError, methodNotAllowed } = require('../errors');
const { upload, requireMultipart, checkPhoto, savePhoto, removePhoto } = require('../photos');

const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;

function parseId(value) {
  const id = Number(value);
  if (!/^[1-9]\d*$/.test(String(value)) || id > 2147483647) {
    throw new HttpError(400, 'INVALID_ID', `Ідентифікатор має бути цілим числом більше 0, отримано: ${value}`);
  }
  return id;
}

function checkName(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, 'NAME_REQUIRED', 'Назва речі обовʼязкова і не може бути порожньою');
  }
  const name = value.trim();
  if (name.length > NAME_MAX) {
    throw new HttpError(400, 'INVALID_FIELD', `Назва має бути не довшою за ${NAME_MAX} символів`);
  }
  return name;
}

function checkDescription(value) {
  if (typeof value !== 'string' || value.length > DESCRIPTION_MAX) {
    throw new HttpError(400, 'INVALID_FIELD', `Опис має бути текстом до ${DESCRIPTION_MAX} символів`);
  }
  return value;
}

function checkAllowedFields(body, allowed) {
  const extra = Object.keys(body).filter((key) => !allowed.includes(key));
  if (extra.length > 0) {
    throw new HttpError(400, 'INVALID_FIELD', `Ці поля не можна передавати: ${extra.join(', ')}`);
  }
}

async function getItemOr404(id) {
  const row = await repo.findById(id);
  if (!row) {
    throw new HttpError(404, 'ITEM_NOT_FOUND', `Річ з id ${id} не знайдено`);
  }
  return row;
}

function createItemsRouter(photosDir) {
  const router = express.Router();

  router.route('/')
    .get(async (req, res) => {
      const rows = await repo.findAll();
      res.json(rows.map(repo.toItem));
    })
    .post(requireMultipart, upload.single('photo'), async (req, res) => {
      const body = req.body || {};
      checkAllowedFields(body, ['inventory_name', 'description']);
      const name = checkName(body.inventory_name);
      const description = body.description === undefined ? '' : checkDescription(body.description);

      let photoFile = null;
      let photoType = null;
      if (req.file) {
        photoType = checkPhoto(req.file);
        photoFile = await savePhoto(photosDir, req.file.buffer, photoType);
      }

      let row;
      try {
        row = await repo.create(name, description, photoFile, photoType);
      } catch (err) {
        await removePhoto(photosDir, photoFile);
        throw err;
      }

      res.status(201).location(`/items/${row.id}`).json(repo.toItem(row));
    })
    .all(methodNotAllowed([
      'GET', 'HEAD',
      'POST',
    ]));

  router.route('/:id')
    .get(async (req, res) => {
      const row = await getItemOr404(parseId(req.params.id));
      res.json(repo.toItem(row));
    })
    .patch(express.json(), async (req, res) => {
      const id = parseId(req.params.id);
      if (!req.is('application/json')) {
        throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Очікується тіло application/json');
      }
      const body = req.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new HttpError(400, 'INVALID_JSON', 'Тіло запиту має бути JSON-обʼєктом');
      }
      checkAllowedFields(body, ['name', 'description']);
      if (body.name === undefined && body.description === undefined) {
        throw new HttpError(400, 'NO_FIELDS', 'Передайте хоча б одне поле: name або description');
      }
      const name = body.name === undefined ? null : checkName(body.name);
      const description = body.description === undefined ? null : checkDescription(body.description);

      const row = await repo.update(id, name, description);
      if (!row) {
        throw new HttpError(404, 'ITEM_NOT_FOUND', `Річ з id ${id} не знайдено`);
      }
      res.json(repo.toItem(row));
    })
    .delete(async (req, res) => {
      const id = parseId(req.params.id);
      const deleted = await repo.remove(id);
      if (!deleted) {
        throw new HttpError(404, 'ITEM_NOT_FOUND', `Річ з id ${id} не знайдено`);
      }
      await removePhoto(photosDir, deleted.photo_file);
      res.status(204).end();
    })
    .all(methodNotAllowed([
      'GET', 'HEAD',
      'PATCH',
      'DELETE',
    ]));

  router.route('/:id/photo')
    .get(async (req, res, next) => {
      const row = await getItemOr404(parseId(req.params.id));
      if (!row.photo_file) {
        throw new HttpError(404, 'PHOTO_NOT_FOUND', `У речі з id ${row.id} ще немає фото`);
      }
      const options = {
        root: photosDir,
        headers: { 'Content-Type': row.photo_type, 'X-Content-Type-Options': 'nosniff' },
      };
      res.sendFile(row.photo_file, options, (err) => {
        if (!err) return;
        if (err.code === 'ENOENT') {
          return next(new HttpError(404, 'PHOTO_NOT_FOUND', `Файл фото речі з id ${row.id} не знайдено`));
        }
        next(err);
      });
    })
    .put(requireMultipart, upload.single('photo'), async (req, res) => {
      const id = parseId(req.params.id);
      if (!req.file) {
        throw new HttpError(400, 'PHOTO_REQUIRED', 'Передайте файл у полі photo');
      }
      checkAllowedFields(req.body || {}, []);
      const photoType = checkPhoto(req.file);
      const photoFile = await savePhoto(photosDir, req.file.buffer, photoType);

      let result;
      try {
        result = await repo.setPhoto(id, photoFile, photoType);
      } catch (err) {
        await removePhoto(photosDir, photoFile);
        throw err;
      }
      if (!result) {
        await removePhoto(photosDir, photoFile);
        throw new HttpError(404, 'ITEM_NOT_FOUND', `Річ з id ${id} не знайдено`);
      }

      await removePhoto(photosDir, result.oldFile);
      if (result.oldFile) {
        res.status(200);
      } else {
        res.status(201).location(`/items/${id}/photo`);
      }
      res.json(repo.toItem(result.row));
    })
    .all(methodNotAllowed(['GET', 'HEAD', 'PUT']));

  return router;
}

module.exports = {
  createItemsRouter,
  parseId,
  getItemOr404,
};
