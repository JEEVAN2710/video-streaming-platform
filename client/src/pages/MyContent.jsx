import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, Film, Radio, Pencil, Trash2, X, Check,
  Clock, Eye, Heart, Play, AlertTriangle
} from 'lucide-react';

const CATEGORIES = ['General','Gaming','Music','Education','Technology','Sports','Entertainment','News','Cooking','Travel'];

const timeAgo = (date) => {
  if (!date) return 'N/A';
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};

// ─── Confirm Dialog ───────────────────────────────────────────────────────────
const ConfirmDialog = ({ message, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
    <div className="bg-gray-900 border border-red-500/40 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl">
      <div className="flex items-center gap-3 mb-4">
        <AlertTriangle className="text-red-400" size={28} />
        <h2 className="text-xl font-bold">Confirm Delete</h2>
      </div>
      <p className="text-gray-400 mb-6">{message}</p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 border border-gray-700 hover:bg-gray-800 text-white font-semibold py-2 rounded-lg transition-colors">
          Cancel
        </button>
        <button onClick={onConfirm} className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-lg transition-colors">
          Delete
        </button>
      </div>
    </div>
  </div>
);

// ─── Edit Video Modal ─────────────────────────────────────────────────────────
const EditVideoModal = ({ video, onSave, onClose }) => {
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description || '');
  const [category, setCategory] = useState(video.category || 'General');
  const [thumbnailUrl, setThumbnailUrl] = useState(video.thumbnail || '');
  const [saving, setSaving] = useState(false);

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => setThumbnailUrl(event.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axios.put(`/api/video/${video._id}`, {
        title,
        description,
        category,
        thumbnailBase64: thumbnailUrl !== video.thumbnail ? thumbnailUrl : undefined
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      onSave(res.data);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2"><Pencil size={20} className="text-blue-400" /> Edit Video</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={22} /></button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 transition-colors" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 transition-colors resize-none" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 transition-colors">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Thumbnail</label>
            <div className="flex items-center gap-4">
              <img 
                src={thumbnailUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(title)}&background=random&size=200`} 
                alt="Thumbnail" 
                className="w-24 aspect-video object-cover rounded-lg border border-gray-700"
              />
              <label className="bg-gray-800 hover:bg-gray-700 border border-gray-600 px-4 py-2 rounded-lg cursor-pointer text-sm font-semibold transition-colors">
                Choose Image
                <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              </label>
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button onClick={onClose} className="flex-1 border border-gray-700 hover:bg-gray-800 text-white font-semibold py-2 rounded-lg transition-colors">Cancel</button>
            <button onClick={handleSave} disabled={saving || !title} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? 'Saving...' : <><Check size={16} /> Save Changes</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Edit Stream Modal ────────────────────────────────────────────────────────
const EditStreamModal = ({ stream, onSave, onClose }) => {
  const [title, setTitle] = useState(stream.title);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await axios.put(`/api/live/${stream._id}`, { title }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      onSave(res.data);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2"><Pencil size={20} className="text-purple-400" /> Edit Stream</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={22} /></button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Stream Title</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-purple-500 transition-colors" />
          </div>
          <div className="flex gap-3 mt-2">
            <button onClick={onClose} className="flex-1 border border-gray-700 hover:bg-gray-800 text-white font-semibold py-2 rounded-lg transition-colors">Cancel</button>
            <button onClick={handleSave} disabled={saving || !title} className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {saving ? 'Saving...' : <><Check size={16} /> Save Changes</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const MyContent = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('videos');
  const [videos, setVideos] = useState([]);
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editVideo, setEditVideo] = useState(null);
  const [editStream, setEditStream] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type, id, name }

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (!userId) return setLoading(false);
    const fetchAll = async () => {
      try {
        const [vRes, sRes] = await Promise.all([
          axios.get(`/api/video/by-uploader/${userId}`),
          axios.get(`/api/live/by-streamer/${userId}`)
        ]);
        const fetchedVideos = vRes.data;
        setVideos(fetchedVideos);
        setStreams(sRes.data);

        // Silently backfill duration for any old video that is missing it
        const token = localStorage.getItem('token');
        const missingDuration = fetchedVideos.filter(v => !v.duration || v.duration === 0);
        missingDuration.forEach(video => {
          const el = document.createElement('video');
          el.preload = 'metadata';
          el.src = `/api/video/stream/${video._id}`;
          el.onloadedmetadata = async () => {
            const dur = el.duration;
            el.src = ''; // release resource
            if (dur && dur > 0 && isFinite(dur)) {
              try {
                await axios.put(`/api/video/${video._id}`, { duration: dur }, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                // Update local state so the UI reflects it instantly
                setVideos(prev => prev.map(v =>
                  v._id === video._id ? { ...v, duration: dur } : v
                ));
              } catch (e) { /* silent */ }
            }
          };
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user?._id, user?.id]);

  const handleDeleteVideo = async () => {
    try {
      await axios.delete(`/api/video/${confirmDelete.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setVideos(prev => prev.filter(v => v._id !== confirmDelete.id));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    } finally {
      setConfirmDelete(null);
    }
  };

  const handleDeleteStream = async () => {
    try {
      await axios.delete(`/api/live/${confirmDelete.id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStreams(prev => prev.filter(s => s._id !== confirmDelete.id));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete');
    } finally {
      setConfirmDelete(null);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white" />
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <LayoutDashboard className="text-blue-400" size={28} />
        <h1 className="text-3xl font-bold">My Content</h1>
      </div>
      <p className="text-gray-500 text-sm mb-6">Manage, edit, or delete your uploaded videos and past streams</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-gray-800 pb-0">
        <button
          onClick={() => setTab('videos')}
          className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm border-b-2 transition-colors ${tab === 'videos' ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
        >
          <Film size={18} /> Videos ({videos.length})
        </button>
        <button
          onClick={() => setTab('streams')}
          className={`flex items-center gap-2 px-5 py-3 font-semibold text-sm border-b-2 transition-colors ${tab === 'streams' ? 'border-purple-500 text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-300'}`}
        >
          <Radio size={18} /> Streams ({streams.length})
        </button>
      </div>

      {/* ── VIDEOS TAB ── */}
      {tab === 'videos' && (
        videos.length === 0 ? (
          <div className="text-center py-20 bg-gray-800/30 rounded-xl border border-gray-800 text-gray-500">
            <Film size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">No videos uploaded yet</p>
            <Link to="/upload" className="mt-4 inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full text-sm font-bold transition-colors">Upload a Video</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {videos.map(video => (
              <div key={video._id} className="flex gap-4 items-center bg-gray-800/50 border border-gray-700 rounded-xl p-4 hover:border-gray-600 transition-colors group">
                {/* Thumbnail */}
                <Link to={`/watch/${video._id}`} className="flex-shrink-0">
                  <div className="relative w-36 aspect-video bg-gray-900 rounded-lg overflow-hidden">
                    <img
                      src={video.thumbnail || `https://ui-avatars.com/api/?name=${encodeURIComponent(video.title)}&background=random&size=200`}
                      alt={video.title}
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Play size={22} className="text-white fill-white" />
                    </div>
                  </div>
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{video.title}</h3>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-400 mt-1">
                    <span className="flex items-center gap-1"><Eye size={12} /> {video.views} views</span>
                    <span className="flex items-center gap-1"><Heart size={12} /> {video.likes} likes</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo(video.uploadDate)}</span>
                    <span className="bg-gray-700 text-gray-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase">{video.category || 'General'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => setEditVideo(video)}
                    className="flex items-center gap-1.5 bg-blue-600/20 hover:bg-blue-600 text-blue-400 hover:text-white border border-blue-600/40 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete({ type: 'video', id: video._id, name: video.title })}
                    className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/40 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ── STREAMS TAB ── */}
      {tab === 'streams' && (
        streams.length === 0 ? (
          <div className="text-center py-20 bg-gray-800/30 rounded-xl border border-gray-800 text-gray-500">
            <Radio size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">No streams found</p>
            <Link to="/dashboard" className="mt-4 inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-full text-sm font-bold transition-colors">Go Live</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {streams.map(stream => (
              <div key={stream._id} className="flex gap-4 items-center bg-gray-800/50 border border-gray-700 rounded-xl p-4 hover:border-gray-600 transition-colors">
                {/* Status badge + icon */}
                <div className="flex-shrink-0 w-36 aspect-video bg-gray-900 rounded-lg flex items-center justify-center relative overflow-hidden">
                  <img
                    src={stream.streamer?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(stream.title)}&background=random&size=200`}
                    alt={stream.title}
                    className="object-cover w-full h-full opacity-50"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    {stream.isLive
                      ? <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 animate-pulse"><Radio size={10} /> LIVE</span>
                      : <span className="bg-gray-700 text-gray-300 text-[10px] font-bold px-2 py-0.5 rounded">ENDED</span>
                    }
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-white truncate">{stream.title}</h3>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-400 mt-1">
                    <span className="flex items-center gap-1"><Heart size={12} /> {stream.likes} likes</span>
                    <span className="flex items-center gap-1"><Eye size={12} /> {stream.viewers} viewers</span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo(stream.startedAt)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => setEditStream(stream)}
                    className="flex items-center gap-1.5 bg-purple-600/20 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-600/40 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    onClick={() => setConfirmDelete({ type: 'stream', id: stream._id, name: stream.title })}
                    className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white border border-red-600/40 px-3 py-2 rounded-lg text-sm font-semibold transition-all"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Modals */}
      {editVideo && (
        <EditVideoModal
          video={editVideo}
          onSave={(updated) => { setVideos(prev => prev.map(v => v._id === updated._id ? { ...v, ...updated } : v)); setEditVideo(null); }}
          onClose={() => setEditVideo(null)}
        />
      )}
      {editStream && (
        <EditStreamModal
          stream={editStream}
          onSave={(updated) => { setStreams(prev => prev.map(s => s._id === updated._id ? { ...s, ...updated } : s)); setEditStream(null); }}
          onClose={() => setEditStream(null)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          message={`Are you sure you want to permanently delete "${confirmDelete.name}"? This cannot be undone.`}
          onConfirm={confirmDelete.type === 'video' ? handleDeleteVideo : handleDeleteStream}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
};

export default MyContent;
