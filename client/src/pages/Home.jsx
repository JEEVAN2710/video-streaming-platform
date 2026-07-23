import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import LiveCard from '../components/LiveCard';
import { Flame, Radio, Clock, Play } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';

const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};

const Home = () => {
  const [videos, setVideos] = useState([]);
  const [streams, setStreams] = useState([]);
  const [pastStreams, setPastStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const socket = useSocket();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [videosRes, streamsRes, pastRes] = await Promise.all([
          axios.get('/api/video'),
          axios.get('/api/live'),
          axios.get('/api/live/past')
        ]);
        setVideos(videosRes.data);
        setStreams(streamsRes.data);
        setPastStreams(pastRes.data);

        // Silently validate all video files against Cloudflare R2 in the background.
        // If any files have been deleted from R2, the backend auto-deletes the DB record
        // and emits a 'video-deleted' socket event — the card disappears from the UI instantly.
        axios.get('/api/video/validate').then(res => {
          if (res.data.removedCount > 0) {
            setVideos(prev => prev.filter(v => res.data.validIds.includes(v._id)));
          }
        }).catch(() => {}); // silent — don't block the UI if validation fails
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Real-time video & stream updates via Socket.io — no refresh needed
  useEffect(() => {
    if (!socket) return;
    
    const handleVideoUpdated = (updatedFields) => {
      setVideos(prev => prev.map(v =>
        v._id === updatedFields._id ? { ...v, ...updatedFields } : v
      ));
    };

    const handleStreamStarted = (newStream) => {
      setStreams(prev => {
        if (prev.some(s => s._id === newStream._id)) return prev;
        return [newStream, ...prev];
      });
    };

    const handleStreamEnded = ({ _id, stream }) => {
      // Remove from active streams
      setStreams(prev => prev.filter(s => s._id !== _id));
      
      // Add to previous streams if provided
      if (stream) {
        setPastStreams(prev => {
          if (prev.some(s => s._id === _id)) return prev;
          return [{ ...stream, isLive: false }, ...prev].slice(0, 20);
        });
      }
    };

    socket.on('video-updated', handleVideoUpdated);
    socket.on('live-stream-started', handleStreamStarted);
    socket.on('live-stream-ended', handleStreamEnded);
    socket.on('video-deleted', ({ _id }) => setVideos(prev => prev.filter(v => v._id !== _id)));

    return () => {
      socket.off('video-updated', handleVideoUpdated);
      socket.off('live-stream-started', handleStreamStarted);
      socket.off('live-stream-ended', handleStreamEnded);
      socket.off('video-deleted');
    };
  }, [socket]);

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div></div>;
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">

      {/* Active Live Streams */}
      {streams.length > 0 && (
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-6 border-b border-gray-800 pb-2">
            <Radio className="text-red-500 animate-pulse" size={24} />
            <h2 className="text-2xl font-bold">Live Now</h2>
            <span className="ml-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">{streams.length}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {streams.map(stream => <LiveCard key={stream._id} stream={stream} />)}
          </div>
        </div>
      )}

      {/* Uploaded Videos */}
      <div className="mb-10">
        <div className="flex items-center gap-2 mb-6 border-b border-gray-800 pb-2">
          <Flame className="text-orange-500" size={24} />
          <h2 className="text-2xl font-bold">Trending Uploads</h2>
        </div>
        {videos.length === 0 ? (
          <div className="text-center py-20 text-gray-500 bg-gray-800/30 rounded-xl border border-gray-800">
            <p className="text-lg">No videos uploaded yet. Be the first!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map(video => <VideoCard key={video._id} video={video} />)}
          </div>
        )}
      </div>

      {/* Past Live Streams */}
      {pastStreams.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-6 border-b border-gray-800 pb-2">
            <Clock className="text-purple-400" size={24} />
            <h2 className="text-2xl font-bold">Previous Streams</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {pastStreams.map(stream => (
              <Link key={stream._id} to={`/live/${stream._id}`} className="flex flex-col gap-2 group cursor-pointer">
                <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden">
                  <img
                    src={stream.streamer?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(stream.title)}&background=random&size=400`}
                    alt={stream.title}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-200 opacity-70"
                  />
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play size={44} className="text-white fill-white" />
                  </div>
                  <div className="absolute bottom-2 left-2 bg-gray-900/90 text-gray-300 text-[10px] font-semibold px-2 py-0.5 rounded flex items-center gap-1">
                    <Clock size={10} /> Ended {timeAgo(stream.endedAt || stream.startedAt)}
                  </div>
                </div>
                <div className="flex gap-3">
                  <img src={stream.streamer?.avatar || 'https://ui-avatars.com/api/?name=U'} alt="" className="w-9 h-9 rounded-full flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-gray-100 font-semibold text-sm line-clamp-2 group-hover:text-purple-400 transition-colors">{stream.title}</h3>
                    <span className="text-gray-400 text-xs">{stream.streamer?.username}</span>
                    <div className="text-gray-500 text-xs">{stream.likes || 0} likes</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
