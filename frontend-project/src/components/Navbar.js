import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function Navbar({ username, onLogout }) {
  const location = useLocation();

  const links = [
    { path: '/products', label: 'Products' },
    { path: '/warehouses', label: 'Warehouses' },
    { path: '/transactions', label: 'Transactions' },
    { path: '/reports', label: 'Reports' },
  ];

  return (
    <nav className="bg-blue-700 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2">
            <span className="font-bold text-xl">StockHub SMS</span>
          </Link>
          <div className="flex items-center space-x-1">
            {links.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 rounded-md text-sm font-medium transition ${
                  location.pathname === link.path
                    ? 'bg-blue-800 text-white'
                    : 'text-blue-100 hover:bg-blue-600'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex items-center ml-4 pl-4 border-l border-blue-500">
              <span className="text-sm text-blue-200 mr-3">{username}</span>
              <button
                onClick={onLogout}
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
