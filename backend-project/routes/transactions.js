const express = require('express');
const router = express.Router();
const StockTransaction = require('../models/StockTransaction');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const auth = require('../middleware/auth');

router.post('/', auth, async (req, res) => {
  try {
    const transaction = new StockTransaction(req.body);
    await transaction.save();
    const product = await Product.findOne({ productCode: req.body.productCode });
    if (product) {
      const qty = req.body.transactionType === 'IN'
        ? req.body.quantityMoved
        : -req.body.quantityMoved;
      product.quantityInStock += qty;
      await product.save();
    }
    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const transactions = await StockTransaction.find().sort({ createdAt: -1 });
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
    const product = await Product.findOne({ productCode: oldTransaction.productCode });
    if (product) {
      const oldQty = oldTransaction.transactionType === 'IN'
        ? oldTransaction.quantityMoved
        : -oldTransaction.quantityMoved;
      product.quantityInStock -= oldQty;
      const newQty = req.body.transactionType === 'IN'
        ? req.body.quantityMoved
        : -req.body.quantityMoved;
      product.quantityInStock += newQty;
      await product.save();
    }
    const transaction = await StockTransaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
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
    const product = await Product.findOne({ productCode: transaction.productCode });
    if (product) {
      const qty = transaction.transactionType === 'IN'
        ? transaction.quantityMoved
        : -transaction.quantityMoved;
      product.quantityInStock -= qty;
      await product.save();
    }
    await StockTransaction.findByIdAndDelete(req.params.id);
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
    const transactions = await StockTransaction.find({
      transactionDate: { $gte: startDate }
    }).sort({ transactionDate: -1 });
    const products = await Product.find();
    const warehouses = await Warehouse.find();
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
