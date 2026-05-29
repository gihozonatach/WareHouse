import React, { useState } from 'react';
import api from '../api/axios';

function WarehouseForm() {
  const [form, setForm] = useState({
    warehouseCode: '',
    warehouseName: '',
    warehouseLocation: '',
  });
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/warehouses', form);
      setMessage('Warehouse added successfully!');
      setForm({ warehouseCode: '', warehouseName: '', warehouseLocation: '' });
    } catch (err) {
      setMessage(err.response?.data?.message || 'Error adding warehouse');
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Add Warehouse</h2>
      {message && (
        <p className={`mb-4 p-2 rounded text-sm ${message.includes('success') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {message}
        </p>
      )}
      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-600">Warehouse Code</label>
          <input type="text" name="warehouseCode" value={form.warehouseCode} onChange={handleChange}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600">Warehouse Name</label>
          <input type="text" name="warehouseName" value={form.warehouseName} onChange={handleChange}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-600">Warehouse Location</label>
          <input type="text" name="warehouseLocation" value={form.warehouseLocation} onChange={handleChange}
            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
        </div>
        <button type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium">
          Add Warehouse
        </button>
      </form>
    </div>
  );
}

export default WarehouseForm;
