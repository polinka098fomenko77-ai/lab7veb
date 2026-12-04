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

function findAll() {
  return db.any('SELECT * FROM items ORDER BY id');
}

function findById(id) {
  return db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
}

function update(id, name, description) {
  return db.oneOrNone(
    `UPDATE items
     SET name = COALESCE($2, name), description = COALESCE($3, description)
     WHERE id = $1
     RETURNING *`,
    [id, name, description]
  );
}

module.exports = {
  toItem,
  create,
  findAll,
  findById,
  update,
};
