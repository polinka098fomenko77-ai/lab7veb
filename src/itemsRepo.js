const db = require('./db');

function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photoUrl: row.photo_file ? `/items/${row.id}/photo` : null,
  };
}

function create(name, description, photoFile, photoType) {
  return db.one(
    'INSERT INTO items (name, description, photo_file, photo_type) VALUES ($1, $2, $3, $4) RETURNING *',
    [name, description, photoFile, photoType]
  );
}

module.exports = {
  toItem,
  create,
};
