import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';

const formatDuration = (seconds) => {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const VideoCard = ({ video }) => {
  return (
    <Link to={`/watch/${video._id}`} className="flex flex-col gap-2 group cursor-pointer">
      <div className="relative aspect-video bg-gray-800 rounded-xl overflow-hidden">
        {/* We use a placeholder image if no thumbnail, or R2 path if available */}
        <img 
          src={video.thumbnail || `https://ui-avatars.com/api/?name=${video.title}&background=random&size=400`} 
          alt={video.title} 
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-200"
        />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play size={48} className="text-white fill-white" />
        </div>
        {video.duration > 0 && (
          <div className="absolute bottom-2 right-2 bg-black/80 px-2 py-1 text-xs font-medium rounded text-white">
            {formatDuration(video.duration)}
          </div>
        )}
      </div>
      <div className="flex gap-3 mt-2">
        <img 
          src={video.uploader?.avatar || 'https://ui-avatars.com/api/?name=U'} 
          alt={video.uploader?.username} 
          className="w-9 h-9 rounded-full mt-1"
        />
        <div className="flex flex-col overflow-hidden">
          <h3 className="text-gray-100 font-semibold text-base line-clamp-2 leading-tight group-hover:text-blue-400 transition-colors">
            {video.title}
          </h3>
          <span className="text-gray-400 text-sm mt-1">{video.uploader?.username || 'Unknown User'}</span>
          <div className="flex items-center text-gray-400 text-sm gap-1">
            <span>{video.views} views</span>
            <span className="text-[10px]">•</span>
            <span>{new Date(video.uploadDate).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default VideoCard;
