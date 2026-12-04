const path = require('path');
const express = require('express');
const { methodNotAllowed } = require('../errors');

const router = express.Router();
const publicDir = path.join(__dirname, '..', '..', 'public');

for (const name of ['RegisterForm.html', 'SearchForm.html']) {
  router.route(`/${name}`)
    .get((req, res) => res.sendFile(path.join(publicDir, name)))
    .all(methodNotAllowed(['GET', 'HEAD']));
}

module.exports = router;
