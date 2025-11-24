import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

const links = [
  { name: 'Dashboard', path: '/' },
  { name: 'Operations', path: '/operations' },
  { name: 'Vehicles', path: '/vehicles' },
];

const Layout = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg">
        <div className="h-16 flex items-center px-4 border-b">
          <span className="text-lg font-bold"> Karanix Tour</span>
        </div>
        <nav className="mt-4">
          {links.map(link => (
            <NavLink
              key={link.path}
              to={link.path}
              end
              className={({ isActive }) =>
                `block px-4 py-2 text-gray-700 hover:bg-gray-200 transition ${
                  isActive ? 'bg-blue-100 text-blue-700 font-semibold' : ''
                }`
              }
            >
              {link.name}
            </NavLink>
          ))}
        </nav>
      </aside>

      
      <div className="flex-grow flex flex-col">
        
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl font-semibold">Dashboard</h1>
          </div>
          <div>
            <button
              onClick={handleLogout}
              className="bg-red-500 text-white px-3 py-1 rounded-md hover:bg-red-600 transition"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-grow p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
