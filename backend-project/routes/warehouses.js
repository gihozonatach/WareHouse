const express = require('express');
const router = express.Router();
const Warehouse = require('../models/Warehouse');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const warehouse = await Warehouse.create(req.body);
    res.status(201).json(warehouse);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const warehouses = await Warehouse.findAll();
    res.json(warehouses);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
