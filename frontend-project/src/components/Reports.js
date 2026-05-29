import React, { useState } from 'react';
import api from '../api/axios';

function Reports() {
  const [report, setReport] = useState(null);
  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(false);

  const fetchReport = async (p) => {
    setLoading(true);
    setPeriod(p);
    try {
      const res = await api.get(`/transactions/reports?period=${p}`);
      setReport(res.data);
    } catch (err) {
      alert('Error fetching report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Inventory Reports</h2>
      <div className="flex gap-3 mb-6">
        {['daily', 'weekly', 'monthly'].map((p) => (
          <button
            key={p}
            onClick={() => fetchReport(p)}
            className={`px-5 py-2 rounded-lg font-medium transition ${
              period === p && report
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      {loading && <p className="text-gray-500">Loading report...</p>}

      {report && !loading && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white shadow rounded-lg p-5 border-l-4 border-blue-500">
              <p className="text-sm text-gray-500">Available Stock</p>
              <p className="text-2xl font-bold text-gray-800">{report.availableStock}</p>
            </div>
            <div className="bg-white shadow rounded-lg p-5 border-l-4 border-green-500">
              <p className="text-sm text-gray-500">Stock In ({period})</p>
              <p className="text-2xl font-bold text-green-600">{report.totalStockIn}</p>
            </div>
            <div className="bg-white shadow rounded-lg p-5 border-l-4 border-red-500">
              <p className="text-sm text-gray-500">Stock Out ({period})</p>
              <p className="text-2xl font-bold text-red-600">{report.totalStockOut}</p>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-gray-700 mt-6 mb-3">Stock Transactions ({period})</h3>
          <div className="overflow-x-auto">
            <table className="w-full bg-white shadow-md rounded-lg overflow-hidden">
              <thead className="bg-blue-600 text-white">
                <tr>
                  <th className="px-4 py-3 text-left text-sm">Date</th>
                  <th className="px-4 py-3 text-left text-sm">Product</th>
                  <th className="px-4 py-3 text-left text-sm">Warehouse</th>
                  <th className="px-4 py-3 text-left text-sm">Type</th>
                  <th className="px-4 py-3 text-left text-sm">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {report.transactions.map((tx) => (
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
                  </tr>
                ))}
                {report.transactions.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-4 py-6 text-center text-gray-400">No transactions for this period</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;
