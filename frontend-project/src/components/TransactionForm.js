import React, { useState, useEffect } from 'react';
import api from '../api/axios';

function TransactionForm() {
  const [form, setForm] = useState({
    transactionDate: '',
    quantityMoved: '',
    transactionType: 'IN',
    productCode: '',
    warehouseCode: '',
  });
  const [transactions, setTransactions] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  const fetchData = async () => {
    try {
      const [txRes, prodRes, whRes] = await Promise.all([
        api.get('/transactions'),
        api.get('/products'),
        api.get('/warehouses'),
      ]);
      setTransactions(txRes.data);
      setProducts(prodRes.data);
      setWarehouses(whRes.data);
    } catch {
      console.error('Error fetching data');
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      const payload = { ...form, quantityMoved: Number(form.quantityMoved) };
      if (editingId) {
        await api.put(`/transactions/${editingId}`, payload);
        setMessage('Transaction updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/transactions', payload);
        setMessage('Transaction added successfully!');
      }
      setForm({
        transactionDate: '',
        quantityMoved: '',
        transactionType: 'IN',
        productCode: '',
        warehouseCode: '',
      });
      fetchData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error saving transaction');
    }
  };

  const handleEdit = (tx) => {
    setForm({
      transactionDate: tx.transactionDate.slice(0, 10),
      quantityMoved: tx.quantityMoved,
      transactionType: tx.transactionType,
      productCode: tx.productCode,
      warehouseCode: tx.warehouseCode,
    });
    setEditingId(tx._id);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      setMessage('Transaction deleted successfully!');
      fetchData();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error deleting transaction');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({
      transactionDate: '',
      quantityMoved: '',
      transactionType: 'IN',
      productCode: '',
      warehouseCode: '',
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        {editingId ? 'Edit Transaction' : 'Add Transaction'}
      </h2>
      {message && (
        <p className={`mb-4 p-2 rounded text-sm ${message.includes('successfully') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {message}
        </p>
      )}
      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6 space-y-4 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-600">Transaction Date</label>
            <input type="date" name="transactionDate" value={form.transactionDate} onChange={handleChange}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600">Quantity Moved</label>
            <input type="number" name="quantityMoved" value={form.quantityMoved} onChange={handleChange} min="1"
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600">Transaction Type</label>
            <select name="transactionType" value={form.transactionType} onChange={handleChange}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none">
              <option value="IN">Stock In</option>
              <option value="OUT">Stock Out</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600">Product</label>
            <select name="productCode" value={form.productCode} onChange={handleChange}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required>
              <option value="">Select Product</option>
              {products.map((p) => (
                <option key={p.productCode} value={p.productCode}>
                  {p.productCode} - {p.productName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600">Warehouse</label>
            <select name="warehouseCode" value={form.warehouseCode} onChange={handleChange}
              className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required>
              <option value="">Select Warehouse</option>
              {warehouses.map((w) => (
                <option key={w.warehouseCode} value={w.warehouseCode}>
                  {w.warehouseCode} - {w.warehouseName}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit"
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium">
            {editingId ? 'Update Transaction' : 'Add Transaction'}
          </button>
          {editingId && (
            <button type="button" onClick={handleCancelEdit}
              className="bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500 transition">
              Cancel
            </button>
          )}
        </div>
      </form>

      <h3 className="text-xl font-bold text-gray-800 mb-4">Transaction History</h3>
      <div className="overflow-x-auto">
        <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
          <thead className="bg-blue-600 text-white">
            <tr>
              <th className="px-4 py-3 text-left text-sm">Date</th>
              <th className="px-4 py-3 text-left text-sm">Product</th>
              <th className="px-4 py-3 text-left text-sm">Warehouse</th>
              <th className="px-4 py-3 text-left text-sm">Type</th>
              <th className="px-4 py-3 text-left text-sm">Qty</th>
              <th className="px-4 py-3 text-left text-sm">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {transactions.map((tx) => (
              <tr key={tx._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm">{new Date(tx.transactionDate).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-sm">{tx.productCode}</td>
                <td className="px-4 py-3 text-sm">{tx.warehouseCode}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    tx.transactionType === 'IN' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {tx.transactionType}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{tx.quantityMoved}</td>
                <td className="px-4 py-3 text-sm space-x-2">
                  <button onClick={() => handleEdit(tx)}
                    className="bg-yellow-500 text-white px-2 py-1 rounded text-xs hover:bg-yellow-600">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(tx._id)}
                    className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan="6" className="px-4 py-6 text-center text-gray-400">No transactions yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default TransactionForm;
