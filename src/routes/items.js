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

function createItemsRouter(photosDir) {
  const router = express.Router();

  router.route('/')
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
      'POST',
    ]));

  return router;
}

module.exports = {
  createItemsRouter,
  parseId,
};
