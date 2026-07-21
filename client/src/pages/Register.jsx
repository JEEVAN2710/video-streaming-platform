import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Video, Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('user');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (username.length < 3 || username.length > 15) {
      setError('Username must be between 3 and 15 characters');
      return;
    }
    if (password.length < 6 || password.length > 15) {
      setError('Password must be between 6 and 15 characters');
      return;
    }
    try {
      const res = await axios.post('/api/auth/register', { username, email, password, role });
      login(res.data.user, res.data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="flex items-center justify-center h-full min-h-[calc(100vh-4rem)]">
      <div className="bg-black p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-800">
        <div className="flex justify-center mb-6">
          <Video size={48} className="text-red-600" />
        </div>
        <h2 className="text-3xl font-bold text-center mb-8">Create Account</h2>
        
        {error && <div className="bg-red-500/20 border border-red-500 text-red-400 p-3 rounded mb-6 text-sm text-center">{error}</div>}
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Username</label>
            <input 
              type="text" 
              required
              maxLength={15}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 focus:outline-none focus:border-red-600 transition-colors"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-gray-500">3-15 characters</span>
              <span className={`text-xs ${username.length < 3 || username.length > 15 ? 'text-red-500' : 'text-gray-500'}`}>
                {username.length}/15
              </span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Email</label>
            <input 
              type="email" 
              required
              maxLength={50}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 focus:outline-none focus:border-red-600 transition-colors"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Password</label>
            <div className="relative">
              <input 
                type={showPassword ? 'text' : 'password'} 
                required
                maxLength={15}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-4 pr-12 py-3 focus:outline-none focus:border-red-600 transition-colors"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white focus:outline-none"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-gray-500">Must be 6-15 characters</span>
              <span className={`text-xs ${password.length < 6 || password.length > 15 ? 'text-red-500' : 'text-gray-500'}`}>
                {password.length}/15
              </span>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Account Type</label>
            <select 
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 focus:outline-none focus:border-red-600 transition-colors"
              value={role}
              onChange={e => setRole(e.target.value)}
            >
              <option value="user">User (Watch Only)</option>
              <option value="streamer">Streamer (Go Live & Upload)</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg transition-colors mt-2">
            Sign Up
          </button>
        </form>
        
        <p className="text-center mt-6 text-gray-400 text-sm">
          Already have an account? <Link to="/login" className="text-red-500 hover:text-red-400 font-medium">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
