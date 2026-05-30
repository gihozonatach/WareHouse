const express = require('express');
const router = express.Router();
const StockTransaction = require('../models/StockTransaction');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const transaction = await StockTransaction.create(req.body);
    const product = await Product.findByCode(req.body.productCode);
    if (product) {
      const qty = req.body.transactionType === 'IN'
        ? req.body.quantityMoved
        : -req.body.quantityMoved;
      await Product.updateQuantityByCode(req.body.productCode, qty);
    }
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const transactions = await StockTransaction.findAll();
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const oldTransaction = await StockTransaction.findById(req.params.id);
    if (!oldTransaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const oldQty = oldTransaction.transactionType === 'IN'
      ? oldTransaction.quantityMoved
      : -oldTransaction.quantityMoved;
    const newQty = req.body.transactionType === 'IN'
      ? req.body.quantityMoved
      : -req.body.quantityMoved;

    if (oldTransaction.productCode === req.body.productCode) {
      await Product.updateQuantityByCode(req.body.productCode, newQty - oldQty);
    } else {
      await Product.updateQuantityByCode(oldTransaction.productCode, -oldQty);
      await Product.updateQuantityByCode(req.body.productCode, newQty);
    }

    const transaction = await StockTransaction.updateById(req.params.id, req.body);
    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const transaction = await StockTransaction.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }
    const qty = transaction.transactionType === 'IN'
      ? transaction.quantityMoved
      : -transaction.quantityMoved;
    await Product.updateQuantityByCode(transaction.productCode, -qty);
    await StockTransaction.deleteById(req.params.id);
    res.json({ message: 'Transaction deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/reports', auth, async (req, res) => {
  try {
    const { period } = req.query;
    const now = new Date();
    let startDate;
    if (period === 'daily') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'weekly') {
      const day = now.getDay();
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      startDate = new Date(0);
    }

    const transactions = await StockTransaction.findSince(startDate);
    const products = await Product.findAll();
    const warehouses = await Warehouse.findAll();
    const stockIn = transactions.filter(t => t.transactionType === 'IN')
      .reduce((sum, t) => sum + t.quantityMoved, 0);
    const stockOut = transactions.filter(t => t.transactionType === 'OUT')
      .reduce((sum, t) => sum + t.quantityMoved, 0);

    res.json({
      period,
      startDate,
      totalStockIn: stockIn,
      totalStockOut: stockOut,
      availableStock: products.reduce((sum, p) => sum + p.quantityInStock, 0),
      transactions,
      products,
      warehouses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
