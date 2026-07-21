import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useWebRTC } from '../hooks/useWebRTC';
import { Users, Radio, Heart, Send } from 'lucide-react';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';

const Live = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [streamData, setStreamData] = useState(null);
  const [viewerCount, setViewerCount] = useState(0);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [likes, setLikes] = useState(0);
  const [streamEndedAt, setStreamEndedAt] = useState(null);
  const [timeAgoText, setTimeAgoText] = useState('');
  const chatEndRef = useRef(null);

  const socket = useSocket();
  const { remoteVideoRef, joinStream } = useWebRTC(id, false);

  // Time ago formatter
  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return "just now";
  };

  // Update time ago text every minute if stream ended
  useEffect(() => {
    if (!streamEndedAt) return;
    setTimeAgoText(getTimeAgo(streamEndedAt));
    const interval = setInterval(() => {
      setTimeAgoText(getTimeAgo(streamEndedAt));
    }, 60000);
    return () => clearInterval(interval);
  }, [streamEndedAt]);

  // Fetch stream metadata
  useEffect(() => {
    const fetchStream = async () => {
      try {
        const res = await axios.get(`/api/live/${id}`);
        setStreamData(res.data);
        setLikes(res.data.likes || 0);
        if (res.data.comments) setChatMessages(res.data.comments);
        
        if (res.data.isLive === false) {
          setStreamEndedAt(res.data.endedAt || new Date());
        }
      } catch (err) {
        console.error('Stream not found');
      }
    };
    fetchStream();
  }, [id]);

  // Once stream data is loaded and socket is ready, join and start WebRTC if live
  useEffect(() => {
    if (!socket || !streamData || streamEndedAt) return;
    joinStream();
  }, [socket, streamData, streamEndedAt]);

  // Socket events for realtime updates
  useEffect(() => {
    if (!socket) return;

    socket.on('viewer-count', count => setViewerCount(count));

    socket.on('chat-message', (msg) => {
      setChatMessages(prev => [...prev, msg]);
    });

    socket.on('stream-like', () => {
      setLikes(prev => prev + 1);
    });

    socket.on('stream-ended', () => {
      setStreamEndedAt(new Date());
    });

    return () => {
      socket.off('viewer-count');
      socket.off('chat-message');
      socket.off('stream-like');
      socket.off('stream-ended');
      // Tell server we left
      socket.emit('leave-stream', id);
    };
  }, [socket, id]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !socket || !user) return;
    socket.emit('chat-message', { streamId: id, username: user.username, text: chatInput });
    setChatInput('');
  };

  const handleLike = () => {
    if (!socket) return;
    socket.emit('stream-like', id);
  };

  if (!streamData) return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
        <p className="text-gray-400">Loading stream...</p>
      </div>
    </div>
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-6">

      {/* Main Stream Area */}
      <div className="flex-1 flex flex-col">
        <div className="w-full bg-black rounded-xl overflow-hidden aspect-video shadow-2xl border border-gray-800 relative">
          <video
            ref={remoteVideoRef}
            className="w-full h-full object-contain"
            autoPlay
            playsInline
            muted={false}
          />

          {streamEndedAt ? (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/90 z-10">
                <Radio size={48} className="text-gray-600 mb-4" />
                <h2 className="text-2xl font-bold text-white mb-2">Stream Ended</h2>
                <p className="text-gray-400 font-medium">Streamed {timeAgoText}</p>
             </div>
          ) : (
             <>
               <div className="absolute top-4 left-4 bg-red-600 px-3 py-1 text-xs font-bold rounded uppercase flex items-center gap-2 text-white shadow-lg">
                 <Radio size={14} className="animate-pulse" />
                 LIVE
               </div>
               <div className="absolute top-4 right-4 bg-black/60 backdrop-blur px-3 py-1 text-xs font-medium rounded flex items-center gap-2 text-white shadow-lg">
                 <Users size={14} />
                 {viewerCount}
               </div>
             </>
          )}
        </div>

        <div className="mt-6">
          <h1 className="text-2xl font-bold">{streamData.title}</h1>

          <div className="flex items-center gap-4 mt-4">
            <img
              src={streamData.streamer?.avatar || `https://ui-avatars.com/api/?name=U`}
              alt="avatar"
              className="w-12 h-12 rounded-full border-2 border-red-500 p-0.5"
            />
            <div>
              <h3 className="font-bold text-lg leading-tight">{streamData.streamer?.username || 'Streamer'}</h3>
              <p className="text-red-400 text-sm font-medium">Streaming Now</p>
            </div>
            <button onClick={handleLike} className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-white font-bold px-4 py-2 rounded-full ml-auto transition-colors">
              <Heart size={18} className="text-red-500" />
              <span>{likes}</span>
            </button>
            <button className="bg-white text-black font-bold px-4 py-2 rounded-full ml-2 hover:bg-gray-200 transition-colors">
              Follow
            </button>
          </div>
        </div>
      </div>

      {/* Live Chat */}
      <div className="w-full lg:w-[350px] bg-gray-900 border border-gray-800 rounded-xl flex flex-col" style={{ height: '600px' }}>
        <div className="p-4 border-b border-gray-800 font-bold flex items-center gap-2">
          Live Chat
        </div>
        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 text-sm">
          <div className="text-gray-500 text-center text-xs">Welcome to the chat room!</div>
          {chatMessages.map((msg, idx) => (
            <div key={idx} className="break-words">
              <span className="font-bold text-red-400 mr-2">{msg.username}:</span>
              <span className="text-gray-200">{msg.text}</span>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>
        <div className="p-4 border-t border-gray-800">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              placeholder={user ? "Say something..." : "Log in to chat"}
              disabled={!user}
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-red-500"
            />
            <button type="submit" disabled={!user || !chatInput.trim()} className="bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors disabled:opacity-50">
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default Live;
