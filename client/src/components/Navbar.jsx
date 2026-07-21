import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Video, Search, User, LogOut } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6 sticky top-0 z-50">
      <Link to="/" className="flex items-center gap-2 text-primary">
        <Video size={28} className="text-red-500" />
        <span className="text-xl font-bold tracking-tight">StreamTube</span>
      </Link>

      <div className="flex-1 max-w-2xl px-8">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Search..." 
            className="w-full bg-gray-900 border border-gray-700 rounded-full py-2 px-4 pl-10 focus:outline-none focus:border-blue-500 transition-colors"
          />
          <Search size={18} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            {(user.role === 'streamer' || user.role === 'admin') && (
              <>
                <Link to="/upload" className="text-gray-300 hover:text-white transition-colors">
                  Upload
                </Link>
                <Link to="/dashboard" className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-full font-medium transition-colors">
                  Go Live
                </Link>
              </>
            )}
            {user.role === 'admin' && (
              <Link to="/admin" className="text-red-400 hover:text-red-300 font-bold border border-red-500/30 bg-red-500/10 px-4 py-2 rounded-full transition-colors">
                Admin Panel
              </Link>
            )}
            <div className="relative group">
              <button className="flex items-center gap-2">
                <img src={user.avatar} alt={user.username} className="w-8 h-8 rounded-full border border-gray-600" />
              </button>
              {/* Invisible bridge to prevent hover loss */}
              <div className="absolute right-0 top-full pt-2 w-48 hidden group-hover:block z-50">
                <div className="bg-gray-800 rounded-md shadow-lg py-1 border border-gray-700">
                  <Link to="/profile" className="block px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">Profile</Link>
                  <button onClick={logout} className="w-full text-left block px-4 py-2 text-sm text-gray-300 hover:bg-gray-700">Logout</button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex gap-4">
            <Link to="/login" className="text-gray-300 hover:text-white transition-colors mt-2">Login</Link>
            <Link to="/register" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-medium transition-colors">Sign Up</Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
