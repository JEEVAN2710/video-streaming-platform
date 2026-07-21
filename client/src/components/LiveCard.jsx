import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';

const LiveCard = ({ stream }) => {
  return (
    <Link to={`/live/${stream._id}`} className="flex flex-col gap-2 group cursor-pointer">
      <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden border-2 border-transparent group-hover:border-red-500 transition-colors">
        <img 
          src={`https://ui-avatars.com/api/?name=${stream.title}&background=900&color=f00&size=400`} 
          alt={stream.title} 
          className="object-cover w-full h-full opacity-80"
        />
        <div className="absolute top-2 left-2 bg-red-600 px-2 py-0.5 text-xs font-bold rounded uppercase flex items-center gap-1 text-white animate-pulse">
          <Radio size={12} />
          LIVE
        </div>
        <div className="absolute bottom-2 left-2 bg-black/80 px-2 py-1 text-xs font-medium rounded flex items-center gap-1 text-white">
          <div className="w-2 h-2 rounded-full bg-red-500"></div>
          {stream.viewers || 0} watching
        </div>
      </div>
      <div className="flex gap-3 mt-2">
        <img 
          src={stream.streamer?.avatar || 'https://ui-avatars.com/api/?name=U'} 
          alt={stream.streamer?.username} 
          className="w-9 h-9 rounded-full mt-1 border-2 border-red-500 p-0.5"
        />
        <div className="flex flex-col overflow-hidden">
          <h3 className="text-gray-100 font-semibold text-base line-clamp-2 leading-tight">
            {stream.title}
          </h3>
          <span className="text-gray-400 text-sm mt-1 hover:text-gray-300">{stream.streamer?.username || 'Unknown Streamer'}</span>
          <span className="text-red-400 text-xs mt-0.5">Started {new Date(stream.startedAt).toLocaleTimeString()}</span>
        </div>
      </div>
    </Link>
  );
};

export default LiveCard;
