import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { User, LogOut, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ videos: 0, streams: 0 });

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (!userId) return;
    const fetchStats = async () => {
      try {
        const res = await axios.get(`/api/user/${userId}/stats`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch stats', err);
      }
    };
    fetchStats();
  }, [user?._id, user?.id]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6 || newPassword.length > 15) {
      return alert('Password must be between 6 and 15 characters');
    }
    
    try {
      setLoading(true);
      await axios.put('/api/auth/password', 
        { newPassword },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }}
      );
      alert('Password updated successfully!');
      setNewPassword('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="p-8 max-w-4xl mx-auto w-full">
      <div className="bg-gray-800 rounded-2xl p-8 border border-gray-700 flex flex-col items-center sm:flex-row sm:items-start gap-8">
        <img 
          src={user.avatar || `https://ui-avatars.com/api/?name=${user.username}&size=200`} 
          alt={user.username} 
          className="w-32 h-32 rounded-full border-4 border-gray-700"
        />
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-3xl font-bold mb-2">{user.username}</h1>
          <p className="text-gray-400 mb-6">{user.email}</p>
          
          {user.role !== 'user' && (
            <div className="flex gap-4 justify-center sm:justify-start">
              <div className="bg-gray-900 px-6 py-3 rounded-xl border border-gray-700 text-center">
                <div className="text-2xl font-bold text-white">{stats.videos}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Videos</div>
              </div>
              <div className="bg-gray-900 px-6 py-3 rounded-xl border border-gray-700 text-center">
                <div className="text-2xl font-bold text-white">{stats.streams}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Streams</div>
              </div>
            </div>
          )}
        </div>
        <div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white px-4 py-2 rounded-lg font-medium transition-colors border border-red-500/50"
          >
            <LogOut size={18} /> Logout
          </button>
        </div>
      </div>

      <div className="mt-8 bg-gray-900 rounded-2xl p-8 border border-gray-800 shadow-xl max-w-md">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <KeyRound className="text-red-500" />
          Change Password
        </h2>
        <form onSubmit={handlePasswordChange} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">New Password (6-15 chars)</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'}
                required
                maxLength={15}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-black border border-gray-700 rounded-lg pl-4 pr-12 py-2 focus:outline-none focus:border-red-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white focus:outline-none"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-gray-500">Must be 6-15 characters</span>
              <span className={`text-xs ${newPassword.length < 6 || newPassword.length > 15 ? 'text-red-500' : 'text-gray-500'}`}>
                {newPassword.length}/15
              </span>
            </div>
          </div>
          <button 
            type="submit" 
            disabled={loading || !newPassword}
            className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
