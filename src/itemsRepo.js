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

function setPhoto(id, photoFile, photoType) {
  return db.tx(async (t) => {
    const old = await t.oneOrNone('SELECT photo_file FROM items WHERE id = $1 FOR UPDATE', [id]);
    if (!old) return null;
    const row = await t.one(
      'UPDATE items SET photo_file = $2, photo_type = $3 WHERE id = $1 RETURNING *',
      [id, photoFile, photoType]
    );
    return { row, oldFile: old.photo_file };
  });
}

function remove(id) {
  return db.oneOrNone('DELETE FROM items WHERE id = $1 RETURNING photo_file', [id]);
}

module.exports = {
  toItem,
  create,
  findAll,
  findById,
  update,
  setPhoto,
  remove,
};
