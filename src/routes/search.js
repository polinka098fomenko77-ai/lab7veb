const express = require('express');
const repo = require('../itemsRepo');
const { methodNotAllowed } = require('../errors');
const { parseId, getItemOr404 } = require('./items');

const router = express.Router();

router.route('/search')
  .get(async (req, res) => {
    const id = parseId(req.query.id ?? '');
    const row = await getItemOr404(id);
    const item = repo.toItem(row);
    if (req.query.includePhoto === undefined) {
      delete item.photoUrl;
    }
    res.json(item);
  })
  .all(methodNotAllowed(['GET', 'HEAD']));

module.exports = router;
