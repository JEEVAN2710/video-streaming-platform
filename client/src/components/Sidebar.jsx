import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, PlaySquare, Radio, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const { user } = useAuth();

  const navItems = [
    { name: 'Home', path: '/', icon: <Home size={20} /> },
    { name: 'Explore', path: '/explore', icon: <Compass size={20} /> }
  ];

  const creatorItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <Radio size={20} /> },
    { name: 'Library', path: '/library', icon: <PlaySquare size={20} /> },
    { name: 'My Content', path: '/my-content', icon: <LayoutDashboard size={20} /> },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-800 hidden md:flex flex-col h-full py-4 overflow-y-auto">
      {/* Main nav */}
      <div className="flex flex-col gap-1 px-3">
        {navItems.map((item) => (
          <Link
            key={item.name}
            to={item.path}
            className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-colors ${
              isActive(item.path)
                ? 'bg-gray-800 text-white font-semibold'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.name}</span>
          </Link>
        ))}
      </div>

      {/* Creator section — only for streamer / admin */}
      {user && (user.role === 'streamer' || user.role === 'admin') && (
        <div className="mt-6 px-3 border-t border-gray-800 pt-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-4">Creator</h3>
          {creatorItems.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-colors ${
                isActive(item.path)
                  ? 'bg-gray-800 text-white font-semibold'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Profile / You */}
      {user && (
        <div className="mt-6 px-3 border-t border-gray-800 pt-4">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-4">You</h3>
          <Link
            to="/profile"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive('/profile') ? 'bg-gray-800 text-white font-semibold' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }`}
          >
            <img
              src={user.avatar || `https://ui-avatars.com/api/?name=${user.username}`}
              alt=""
              className="w-6 h-6 rounded-full"
            />
            <span className="text-sm truncate">{user.username}</span>
          </Link>
        </div>
      )}

      {!user && (
        <div className="mt-8 px-7 py-4 border-t border-gray-800">
          <p className="text-gray-400 text-sm">Sign in to access your Library and more</p>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
