import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { PlaySquare, FolderOpen, Play, ChevronDown, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};

const Library = () => {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFolders, setOpenFolders] = useState({});

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (!userId) return setLoading(false);
    const fetchMyVideos = async () => {
      try {
        const res = await axios.get(`/api/video/by-uploader/${userId}`);
        setVideos(res.data);
        // Open all folders by default
        const cats = [...new Set(res.data.map(v => v.category || 'General'))];
        const initial = {};
        cats.forEach(c => { initial[c] = true; });
        setOpenFolders(initial);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMyVideos();
  }, [user?._id, user?.id]);

  const toggleFolder = (cat) => {
    setOpenFolders(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  // Group videos by category
  const grouped = videos.reduce((acc, video) => {
    const cat = video.category || 'General';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(video);
    return acc;
  }, {});

  if (!user) return (
    <div className="flex flex-col items-center justify-center h-full py-20 text-gray-500">
      <PlaySquare size={56} className="mb-4 opacity-30" />
      <p className="text-xl font-semibold">Sign in to view your Library</p>
    </div>
  );

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white" />
    </div>
  );

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <PlaySquare className="text-purple-400" size={28} />
        <h1 className="text-3xl font-bold">My Library</h1>
      </div>
      <p className="text-gray-500 text-sm mb-8">Your uploaded videos, organised by category</p>

      {videos.length === 0 ? (
        <div className="text-center py-20 text-gray-500 bg-gray-800/30 rounded-xl border border-gray-800">
          <PlaySquare size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-semibold">No videos uploaded yet</p>
          <Link to="/upload" className="mt-4 inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full text-sm font-bold transition-colors">
            Upload Your First Video
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {Object.entries(grouped).map(([category, catVideos]) => (
            <div key={category} className="bg-gray-800/50 border border-gray-700 rounded-2xl overflow-hidden">
              {/* Folder Header */}
              <button
                onClick={() => toggleFolder(category)}
                className="w-full flex items-center gap-3 p-4 hover:bg-gray-700/50 transition-colors"
              >
                <FolderOpen size={22} className="text-yellow-400 flex-shrink-0" />
                <span className="font-bold text-lg">{category}</span>
                <span className="text-gray-400 text-sm ml-1">({catVideos.length} video{catVideos.length !== 1 ? 's' : ''})</span>
                <span className="ml-auto text-gray-400">
                  {openFolders[category] ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </span>
              </button>

              {/* Videos inside folder */}
              {openFolders[category] && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4 pt-0 border-t border-gray-700">
                  {catVideos.map(video => (
                    <Link key={video._id} to={`/watch/${video._id}`} className="flex flex-col gap-2 group">
                      <div className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden">
                        <img
                          src={video.thumbnail || `https://ui-avatars.com/api/?name=${encodeURIComponent(video.title)}&background=random&size=400`}
                          alt={video.title}
                          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Play size={36} className="text-white fill-white" />
                        </div>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-gray-100 line-clamp-2 group-hover:text-blue-400 transition-colors">{video.title}</h3>
                        <div className="flex gap-2 text-xs text-gray-500 mt-0.5">
                          <span>{video.views} views</span>
                          <span>•</span>
                          <span>{timeAgo(video.uploadDate)}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Library;
