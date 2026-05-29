import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Navbar from './components/Navbar';
import ProductForm from './components/ProductForm';
import WarehouseForm from './components/WarehouseForm';
import TransactionForm from './components/TransactionForm';
import Reports from './components/Reports';

function App() {
  const [user, setUser] = useState(localStorage.getItem('username') || null);

  const handleLogin = (username) => setUser(username);
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setUser(null);
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-100">
        <Navbar username={user} onLogout={handleLogout} />
        <div className="py-6">
          <Routes>
            <Route path="/products" element={<ProductForm />} />
            <Route path="/warehouses" element={<WarehouseForm />} />
            <Route path="/transactions" element={<TransactionForm />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/" element={<Navigate to="/products" replace />} />
            <Route path="*" element={<Navigate to="/products" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
