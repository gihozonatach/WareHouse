require('dotenv').config();
const { initDB } = require('../config/db');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Product = require('../models/Product');
const Warehouse = require('../models/Warehouse');
const StockTransaction = require('../models/StockTransaction');

const seed = async () => {
  await initDB();

  try {
    await User.deleteAll();
    await Product.deleteAll();
    await Warehouse.deleteAll();
    await StockTransaction.deleteAll();

    const hashed = await bcrypt.hash('password123', 10);
    const user = await User.create({ username: 'admin', password: hashed });

    await Warehouse.create({ warehouseCode: 'W001', warehouseName: 'Main Warehouse', warehouseLocation: 'City Center' });
    await Warehouse.create({ warehouseCode: 'W002', warehouseName: 'Overflow Warehouse', warehouseLocation: 'Industrial Park' });

    await Product.create({
      productCode: 'P001',
      productName: 'Widget A',
      category: 'Widgets',
      quantityInStock: 80,
      unitPrice: 9.99,
      supplierName: 'Acme Corp',
      dateReceived: new Date()
    });

    await Product.create({
      productCode: 'P002',
      productName: 'Gadget B',
      category: 'Gadgets',
      quantityInStock: 80,
      unitPrice: 19.99,
      supplierName: 'Globex',
      dateReceived: new Date()
    });

    await StockTransaction.create({
      transactionDate: new Date(),
      quantityMoved: 20,
      transactionType: 'OUT',
      productCode: 'P001',
      warehouseCode: 'W001'
    });

    await StockTransaction.create({
      transactionDate: new Date(),
      quantityMoved: 30,
      transactionType: 'IN',
      productCode: 'P002',
      warehouseCode: 'W002'
    });

    console.log('Seed complete: admin created, example warehouses, products, and transactions inserted.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seed();
