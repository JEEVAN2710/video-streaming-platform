import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useWebRTC } from '../hooks/useWebRTC';
import axios from 'axios';
import { Video, Monitor, Radio } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [streamId, setStreamId] = useState(null);
  const [pendingSource, setPendingSource] = useState(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [likes, setLikes] = useState(0);
  const [chatMessages, setChatMessages] = useState([]);
  const { startStream, stopStream, localVideoRef, isLive, error } = useWebRTC(streamId, true);
  const socket = useSocket();
  const [notification, setNotification] = useState('');

  useEffect(() => {
    const fetchActiveStream = async () => {
      try {
        const res = await axios.get('/api/live/my-active-stream', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        if (res.data.activeStream) {
          setStreamId(res.data.activeStream._id);
          setTitle(res.data.activeStream.title);
          setNotification('You have an active stream that was left running! Click Start Camera or Share Screen to resume broadcasting to it.');
          setTimeout(() => setNotification(''), 10000);
        }
      } catch (err) { console.error('Failed to fetch active stream', err); }
    };
    fetchActiveStream();
  }, []);

  // Once streamId is set, start the actual media stream
  useEffect(() => {
    if (streamId && pendingSource) {
      startStream(pendingSource);
      setPendingSource(null);
    }
  }, [streamId, pendingSource]);

  // Listen for viewer count updates
  useEffect(() => {
    if (socket && isLive) {
      socket.on('viewer-count', count => setViewerCount(count));
      
      socket.on('chat-message', (msg) => {
        setChatMessages(prev => [...prev, msg]);
      });
      
      socket.on('stream-like', () => {
        setLikes(prev => prev + 1);
      });

      return () => {
        socket.off('viewer-count');
        socket.off('chat-message');
        socket.off('stream-like');
      };
    }
  }, [socket, isLive]);

  const handleStartStream = async (source) => {
    if (!title) return alert('Please enter a stream title');
    
    if (streamId) {
      // Resume existing stream
      setPendingSource(source);
      return;
    }

    try {
      const res = await axios.post('/api/live/start', { title }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      // Set pending source first, then streamId — the useEffect above will call startStream
      setPendingSource(source);
      setStreamId(res.data._id);
    } catch (err) {
      console.error(err);
      alert('Failed to start stream record');
    }
  };

  const handleStopStream = async () => {
    await stopStream();
    if (streamId) {
      await axios.post(`/api/live/end/${streamId}`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setStreamId(null);
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto w-full relative">
      {notification && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 mt-4 z-50 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-2xl font-semibold flex items-center gap-2 animate-bounce">
          <Radio size={18} /> {notification}
        </div>
      )}
      <h1 className="text-3xl font-bold mb-8 flex items-center gap-2">
        <Radio className="text-red-500" /> Creator Dashboard
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Controls */}
        <div className="lg:col-span-1 bg-gray-800 p-6 rounded-2xl border border-gray-700 h-fit">
          <h2 className="text-xl font-bold mb-4">Stream Settings</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-400 mb-1">Stream Title</label>
            <input 
              type="text" 
              placeholder="E.g., Coding a React App Live!"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500 transition-colors"
              value={title}
              onChange={e => setTitle(e.target.value)}
              disabled={isLive}
            />
          </div>

          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

          {!isLive ? (
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handleStartStream('camera')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Video size={18} /> Start Camera Stream
              </button>
              <button 
                onClick={() => handleStartStream('screen')}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Monitor size={18} /> Share Screen
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
               <div className="bg-red-500/20 text-red-400 p-3 rounded-lg border border-red-500/50 flex items-center gap-2">
                 <Radio className="animate-pulse" size={18} /> YOU ARE LIVE
               </div>
               <button 
                onClick={handleStopStream}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
              >
                End Stream
              </button>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-2">
          <div className="bg-black aspect-video rounded-2xl overflow-hidden shadow-2xl relative border border-gray-700">
             <video 
                ref={localVideoRef}
                autoPlay 
                playsInline 
                muted // Always mute local video
                className="w-full h-full object-contain bg-black"
              ></video>
              
              {!isLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80">
                  <Video size={48} className="text-gray-600 mb-2" />
                  <p className="text-gray-400 font-medium">Offline</p>
                </div>
              )}
          </div>
          {isLive && (
            <div className="mt-4 flex justify-between text-sm text-gray-400 border-t border-gray-800 pt-4">
               <p>URL: <span className="text-red-400 select-all">{`${window.location.protocol}//${window.location.hostname}:5173/live/${streamId}`}</span></p>
               <p>Viewers: <span className="font-bold text-white">{viewerCount}</span></p>
               <p>Likes: <span className="font-bold text-white">{likes}</span></p>
            </div>
          )}
        </div>
      </div>

      {isLive && (
        <div className="w-full lg:w-[350px] bg-gray-900 border border-gray-800 rounded-xl flex flex-col h-[500px]">
          <div className="p-4 border-b border-gray-800 font-bold flex items-center gap-2">
            Broadcaster Chat
          </div>
          <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 text-sm">
            <div className="text-gray-500 text-center text-xs">You are live! Read comments here.</div>
            {chatMessages.map((msg, idx) => (
              <div key={idx} className="break-words">
                <span className="font-bold text-red-400 mr-2">{msg.username}:</span> 
                <span className="text-gray-200">{msg.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
