import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { ShieldAlert, User as UserIcon, CloudOff, RefreshCw, Trash2, CheckCircle } from 'lucide-react';

const Admin = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Cloud sync state
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null); // { orphaned: [], message: '' }
  const [deleting, setDeleting] = useState(false);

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

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await axios.get('/api/admin/sync-videos', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSyncResult(res.data);
    } catch (err) {
      setSyncResult({ message: 'Sync failed: ' + (err.response?.data?.error || err.message), orphaned: [] });
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteOrphaned = async () => {
    if (!confirm(`This will permanently delete ${syncResult.orphaned.length} orphaned database record(s). Continue?`)) return;
    setDeleting(true);
    try {
      const res = await axios.get('/api/admin/sync-videos?delete=true', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setSyncResult(res.data);
    } catch (err) {
      setSyncResult({ ...syncResult, message: 'Deletion failed: ' + (err.response?.data?.error || err.message) });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-400">Loading admin panel...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8">
      <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
        <ShieldAlert size={32} className="text-red-500" />
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      </div>

      {/* ── Cloud Storage Sync Section ── */}
      <div className="bg-black border border-gray-800 rounded-xl p-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <CloudOff size={24} className="text-yellow-400" />
            <div>
              <h2 className="text-lg font-bold">Cloud Storage Sync</h2>
              <p className="text-gray-400 text-sm">Find database records whose video files have been deleted from Cloudflare R2</p>
            </div>
          </div>
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-5 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Scanning...' : 'Scan for Orphaned Files'}
          </button>
        </div>

        {syncResult && (
          <div className="mt-4">
            {/* Summary Banner */}
            <div className={`flex items-center gap-3 p-4 rounded-lg mb-4 ${syncResult.orphaned?.length > 0 ? 'bg-red-900/20 border border-red-700/40 text-red-300' : 'bg-green-900/20 border border-green-700/40 text-green-300'}`}>
              {syncResult.orphaned?.length > 0
                ? <CloudOff size={18} />
                : <CheckCircle size={18} />
              }
              <span className="text-sm font-medium">{syncResult.message}</span>
            </div>

            {/* Orphaned List */}
            {syncResult.orphaned?.length > 0 && (
              <>
                <div className="rounded-lg border border-gray-800 overflow-hidden mb-4">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="bg-gray-900 border-b border-gray-800 text-gray-400">
                        <th className="px-4 py-3 font-semibold">Video Title</th>
                        <th className="px-4 py-3 font-semibold">Uploader</th>
                        <th className="px-4 py-3 font-semibold">Filename (Key)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syncResult.orphaned.map(v => (
                        <tr key={v._id} className="border-b border-gray-800 hover:bg-gray-900/50">
                          <td className="px-4 py-3 text-white font-medium">{v.title}</td>
                          <td className="px-4 py-3 text-gray-400">{v.uploader}</td>
                          <td className="px-4 py-3 text-gray-500 font-mono text-xs truncate max-w-xs">{v.filename}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={handleDeleteOrphaned}
                  disabled={deleting}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {deleting ? 'Deleting...' : `Delete ${syncResult.orphaned.length} Orphaned Record(s) from DB`}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Users Table ── */}
      <div className="bg-black border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-800">
          <UserIcon size={20} className="text-gray-400" />
          <h2 className="text-lg font-bold">All Users</h2>
          <span className="ml-auto text-sm text-gray-500">{users.length} total</span>
        </div>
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
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img src={u.avatar} alt="avatar" className="w-10 h-10 rounded-full bg-gray-800" />
                    <span className="font-bold">{u.username}</span>
                  </div>
                </td>
                <td className="p-4 text-gray-400">{u.email}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 text-xs font-bold rounded uppercase ${
                    u.role === 'admin'    ? 'bg-red-500/20 text-red-400' :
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
