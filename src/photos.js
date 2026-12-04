const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { HttpError } = require('./errors');

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE, files: 1, fields: 10 },
});

function requireMultipart(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next(new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Очікується тіло multipart/form-data'));
  }
  next();
}

function detectImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  const head = buf.subarray(0, 12).toString('latin1');
  if (head.startsWith('GIF87a') || head.startsWith('GIF89a')) {
    return 'image/gif';
  }
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

function checkPhoto(file) {
  const type = detectImageType(file.buffer);
  if (!type) {
    throw new HttpError(400, 'INVALID_PHOTO', 'Файл не є зображенням JPEG, PNG, GIF чи WebP');
  }
  return type;
}

async function savePhoto(photosDir, buffer, type) {
  const fileName = `${crypto.randomUUID()}.${EXTENSIONS[type]}`;
  await fs.writeFile(path.join(photosDir, fileName), buffer);
  return fileName;
}

async function removePhoto(photosDir, fileName) {
  if (!fileName) return;
  try {
    await fs.unlink(path.join(photosDir, fileName));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
  }
}

module.exports = { upload, requireMultipart, checkPhoto, savePhoto, removePhoto };
