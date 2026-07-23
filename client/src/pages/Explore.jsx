import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Compass, Play } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';

const formatDuration = (seconds) => {
  if (!seconds || seconds === 0) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const CATEGORIES = ['All','Gaming','Music','Education','Technology','Sports','Entertainment','News','Cooking','Travel','General'];

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};

const Explore = () => {
  const [videos, setVideos] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      try {
        const params = activeCategory !== 'All' ? `?category=${activeCategory}` : '';
        const res = await axios.get(`/api/video${params}`);
        setVideos(res.data);

        // After fetching, silently validate all files against R2 in the background.
        // Only runs on the 'All' category to avoid duplicate calls across filters.
        if (activeCategory === 'All') {
          axios.get('/api/video/validate').then(valRes => {
            if (valRes.data.removedCount > 0) {
              setVideos(prev => prev.filter(v => valRes.data.validIds.includes(v._id)));
            }
          }).catch(() => {});
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchVideos();
  }, [activeCategory]);

  // Real-time updates via Socket.io
  useEffect(() => {
    if (!socket) return;
    const handleVideoUpdated = (updatedFields) => {
      setVideos(prev => prev.map(v =>
        v._id === updatedFields._id ? { ...v, ...updatedFields } : v
      ));
    };
    socket.on('video-updated', handleVideoUpdated);
    socket.on('video-deleted', ({ _id }) => setVideos(prev => prev.filter(v => v._id !== _id)));
    return () => {
      socket.off('video-updated', handleVideoUpdated);
      socket.off('video-deleted');
    };
  }, [socket]);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Compass className="text-blue-400" size={28} />
        <h1 className="text-3xl font-bold">Explore</h1>
      </div>

      {/* Category Chips */}
      <div className="flex gap-2 flex-wrap mb-8">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-5 py-2 rounded-full text-sm font-semibold transition-all border ${
              activeCategory === cat
                ? 'bg-white text-black border-white shadow-lg scale-105'
                : 'bg-gray-800 text-gray-300 border-gray-700 hover:border-gray-500 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Video Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-20 text-gray-500 bg-gray-800/30 rounded-xl border border-gray-800">
          <Compass size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg">No videos in this category yet.</p>
          <p className="text-sm mt-1">Be the first to upload one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {videos.map(video => (
            <Link key={video._id} to={`/watch/${video._id}`} className="flex flex-col gap-2 group cursor-pointer">
              <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden">
                <img
                  src={video.thumbnail || `https://ui-avatars.com/api/?name=${encodeURIComponent(video.title)}&background=random&size=400`}
                  alt={video.title}
                  className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Play size={44} className="text-white fill-white" />
                </div>
                {/* Category badge */}
                {video.category && (
                  <span className="absolute top-2 left-2 bg-blue-600/90 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                    {video.category}
                  </span>
                )}
                {/* Duration badge */}
                {formatDuration(video.duration) && (
                  <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-medium px-2 py-0.5 rounded">
                    {formatDuration(video.duration)}
                  </span>
                )}
              </div>
              <div className="flex gap-3 mt-1">
                <img src={video.uploader?.avatar || 'https://ui-avatars.com/api/?name=U'} alt="" className="w-9 h-9 rounded-full mt-0.5 flex-shrink-0" />
                <div className="overflow-hidden">
                  <h3 className="text-gray-100 font-semibold text-sm line-clamp-2 leading-tight group-hover:text-blue-400 transition-colors">{video.title}</h3>
                  <span className="text-gray-400 text-xs">{video.uploader?.username}</span>
                  <div className="text-gray-500 text-xs">{video.views} views • {timeAgo(video.uploadDate)}</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
