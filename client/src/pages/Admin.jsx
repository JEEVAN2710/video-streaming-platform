import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert, KeyRound, User as UserIcon } from 'lucide-react';

const Admin = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get('/api/admin/users', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setUsers(res.data);
      } catch (err) {
        setError('Failed to load users');
      } finally {
        setLoading(false);
      }
    };
    if (user?.role === 'admin') fetchUsers();
  }, [user]);

  if (loading) return <div className="p-8 text-center text-gray-400">Loading admin panel...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full">
      <div className="flex items-center gap-3 mb-8 border-b border-gray-800 pb-4">
        <ShieldAlert size={32} className="text-red-500" />
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      </div>

      <div className="bg-black border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-900 border-b border-gray-800 text-gray-400 text-sm">
              <th className="p-4 font-semibold">User</th>
              <th className="p-4 font-semibold">Email</th>
              <th className="p-4 font-semibold">Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id} className="border-b border-gray-800 hover:bg-gray-900/50 transition-colors">
                <td className="p-4 flex items-center gap-3">
                  <img src={u.avatar} alt="avatar" className="w-10 h-10 rounded-full bg-gray-800" />
                  <span className="font-bold">{u.username}</span>
                </td>
                <td className="p-4 text-gray-400">{u.email}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 text-xs font-bold rounded uppercase ${
                    u.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                    u.role === 'streamer' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-gray-700 text-gray-300'
                  }`}>
                    {u.role}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Admin;
