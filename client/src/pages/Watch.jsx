import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ThumbsUp, Share2, Bell, CheckCircle, CloudOff, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} minutes ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hours ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)} days ago`;
  if (s < 31536000) return `${Math.floor(s / 2592000)} months ago`;
  return `${Math.floor(s / 31536000)} years ago`;
};

const Watch = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [video, setVideo] = useState(null);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [subscribers, setSubscribers] = useState(0);
  const [copied, setCopied] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [deletingOrphan, setDeletingOrphan] = useState(false);
  const navigate = useNavigate();

  const fetchVideo = useCallback(async () => {
    try {
      // Fetch main video first — never block on recommendations
      const videoRes = await axios.get(`/api/video/${id}`);
      setVideo(videoRes.data);
      setLikes(videoRes.data.likes || 0);
      setViews(videoRes.data.views || 0);
      setSubscribers(videoRes.data.uploader?.subscribers || 0);

      if (user && videoRes.data.likedBy?.some(uid => uid === (user.id || user._id) || uid?._id === (user.id || user._id))) {
        setLiked(true);
      }

      // Handle View Count Logic
      if (!sessionStorage.getItem(`viewed_${id}`)) {
        try {
          const viewRes = await axios.post(`/api/video/${id}/view`);
          setViews(viewRes.data.views);
          sessionStorage.setItem(`viewed_${id}`, 'true');
        } catch (e) { console.error('Failed to update views'); }
      }

      // Fetch recommendations separately — silently ignore if route not available yet
      try {
        const recRes = await axios.get(`/api/video/recommended/${id}`);
        setRecommended(recRes.data);
      } catch {
        // Fallback: show other recent videos
        try {
          const fallback = await axios.get('/api/video');
          setRecommended(fallback.data.filter(v => v._id !== id).slice(0, 8));
        } catch { /* no recommendations, that's fine */ }
      }
    } catch (error) {
      console.error('Failed to fetch video', error);
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => { fetchVideo(); }, [fetchVideo]);

  const handleLike = async () => {
    if (!user) return alert('Please log in to like videos.');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`/api/video/${id}/like`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLiked(res.data.liked);
      setLikes(res.data.likes);
    } catch (err) {
      console.error('Like failed', err);
    }
  };

  const handleSubscribe = async () => {
    if (!user) return alert('Please log in to subscribe.');
    if (!video?.uploader?._id) return;
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`/api/user/${video.uploader._id}/subscribe`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSubscribed(res.data.subscribed);
      setSubscribers(res.data.subscribers);
    } catch (err) {
      console.error('Subscribe failed', err);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCount = (n) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n;
  };

  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div></div>;
  if (!video) return <div className="p-8 text-center text-gray-400">Video not found.</div>;

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-8">

      {/* Main Video Section */}
      <div className="flex-1 min-w-0">
        <div className="w-full bg-black rounded-2xl overflow-hidden aspect-video shadow-2xl flex items-center justify-center">
          {videoError ? (
            <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
              <CloudOff size={64} className="text-gray-600" />
              <div>
                <h3 className="text-xl font-bold text-white mb-1">File Unavailable</h3>
                <p className="text-gray-400 text-sm max-w-xs">This video's file has been deleted from cloud storage. The database record still exists but there is nothing to play.</p>
              </div>
              {user?.role === 'admin' && (
                <button
                  onClick={async () => {
                    if (!confirm('Delete this orphaned database record?')) return;
                    setDeletingOrphan(true);
                    try {
                      await axios.delete(`/api/video/${id}`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                      });
                      navigate('/');
                    } catch (e) {
                      alert('Failed to delete record.');
                    } finally {
                      setDeletingOrphan(false);
                    }
                  }}
                  disabled={deletingOrphan}
                  className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {deletingOrphan ? 'Deleting...' : 'Remove DB Record (Admin)'}
                </button>
              )}
              <Link to="/" className="text-gray-400 hover:text-white text-sm underline">← Go back home</Link>
            </div>
          ) : (
            <video
              className="w-full h-full"
              controls
              autoPlay
              src={`/api/video/stream/${id}`}
              onError={() => setVideoError(true)}
            />
          )}
        </div>

        <div className="mt-5">
          {/* Category tag */}
          {video.category && (
            <span className="text-xs font-semibold bg-blue-600/20 text-blue-400 border border-blue-600/40 px-3 py-1 rounded-full mb-3 inline-block">
              {video.category}
            </span>
          )}
          <h1 className="text-2xl font-bold mt-2">{video.title}</h1>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-4 gap-4 border-b border-gray-800 pb-5">
            {/* Channel Info */}
            <div className="flex items-center gap-3">
              <img src={video.uploader?.avatar || `https://ui-avatars.com/api/?name=U`} alt="avatar" className="w-11 h-11 rounded-full ring-2 ring-gray-700" />
              <div>
                <h3 className="font-bold leading-tight">{video.uploader?.username || 'Unknown'}</h3>
                <p className="text-gray-400 text-sm">{formatCount(subscribers)} subscribers</p>
              </div>
              <button
                onClick={handleSubscribe}
                className={`flex items-center gap-2 font-bold px-5 py-2 rounded-full ml-2 transition-all text-sm ${
                  subscribed
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-200'
                    : 'bg-white hover:bg-gray-200 text-black'
                }`}
              >
                {subscribed ? <><Bell size={14} /> Subscribed</> : 'Subscribe'}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <div className="flex bg-gray-800 rounded-full overflow-hidden border border-gray-700">
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 px-4 py-2 transition-colors border-r border-gray-700 ${liked ? 'text-blue-400' : 'hover:bg-gray-700'}`}
                >
                  <ThumbsUp size={18} fill={liked ? 'currentColor' : 'none'} />
                  <span className="font-medium text-sm">{formatCount(likes)}</span>
                </button>
                <button className="px-4 py-2 hover:bg-gray-700 transition-colors">
                  <ThumbsUp size={18} className="rotate-180" />
                </button>
              </div>
              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-full font-medium text-sm transition-colors"
              >
                {copied ? <><CheckCircle size={16} className="text-green-400" /> Copied!</> : <><Share2 size={16} /> Share</>}
              </button>
            </div>
          </div>

          {/* Description Box */}
          <div className="mt-4 bg-gray-800/70 hover:bg-gray-800 p-4 rounded-xl cursor-pointer transition-colors">
            <div className="flex gap-3 text-sm font-semibold mb-2 text-gray-200">
              <span>{formatCount(views)} views</span>
              <span>•</span>
              <span>{timeAgo(video.uploadDate)}</span>
            </div>
            <p className="whitespace-pre-wrap text-gray-300 text-sm leading-relaxed">
              {video.description || 'No description provided.'}
            </p>
          </div>
        </div>
      </div>

      {/* Recommended Sidebar */}
      <div className="w-full lg:w-[380px] flex-shrink-0">
        <h3 className="font-bold text-lg mb-4">Up Next</h3>
        <div className="flex flex-col gap-3">
          {recommended.length === 0 ? (
            <p className="text-gray-500 text-sm">No recommendations yet. Upload more videos!</p>
          ) : (
            recommended.map(v => (
              <Link key={v._id} to={`/watch/${v._id}`} className="flex gap-3 group hover:bg-gray-800 p-2 rounded-xl transition-colors">
                <div className="w-40 h-24 bg-gray-800 rounded-lg flex-shrink-0 relative overflow-hidden">
                  <img
                    src={v.thumbnail || `https://ui-avatars.com/api/?name=${encodeURIComponent(v.title)}&background=random&size=300`}
                    alt={v.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="flex flex-col justify-center overflow-hidden">
                  <h4 className="font-semibold text-sm line-clamp-2 group-hover:text-blue-400 transition-colors leading-snug">{v.title}</h4>
                  <span className="text-xs text-gray-400 mt-1">{v.uploader?.username}</span>
                  <span className="text-xs text-gray-500">{formatCount(v.views)} views • {timeAgo(v.uploadDate)}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Watch;
