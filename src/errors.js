class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function methodNotAllowed(allowed) {
  return (req, res) => {
    res.set('Allow', allowed.join(', '));
    res.status(405).json({
      error: 'METHOD_NOT_ALLOWED',
      message: `Метод ${req.method} не підтримується для ${req.originalUrl.split('?')[0]}. Дозволено: ${allowed.join(', ')}`,
    });
  };
}

function notFound(req, res) {
  res.status(404).json({ error: 'NOT_FOUND', message: `Шлях ${req.originalUrl.split('?')[0]} не існує` });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.code, message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'INVALID_JSON', message: 'Тіло запиту не є коректним JSON' });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'PHOTO_TOO_LARGE', message: 'Фото має бути не більше 5 МБ' });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ error: 'INVALID_FIELD', message: `Файл можна передати лише у полі photo, отримано: ${err.field}` });
  }
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: 'INVALID_FIELD', message: `Помилка у даних форми: ${err.field || err.message}` });
  }

  console.error(err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Внутрішня помилка сервера' });
}

module.exports = { HttpError, methodNotAllowed, notFound, errorHandler };
