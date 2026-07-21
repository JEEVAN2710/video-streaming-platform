import { useState } from 'react';
import axios from 'axios';
import { Upload as UploadIcon, CheckCircle, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = ['General','Gaming','Music','Education','Technology','Sports','Entertainment','News','Cooking','Travel'];

const Upload = () => {
  const [title, setTitle]           = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory]     = useState('General');
  const [file, setFile]             = useState(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [duration, setDuration]     = useState(0);
  const [uploading, setUploading]   = useState(false);
  const [progress, setProgress]     = useState(0);
  // phase: idle | uploading | processing | done | error
  const [phase, setPhase]           = useState('idle');
  const [errorMsg, setErrorMsg]     = useState('');
  const navigate = useNavigate();

  const generateThumbnail = (file) => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadeddata = () => {
        video.currentTime = Math.min(1, video.duration / 2 || 0.1);
      };
      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve({ thumbnail: canvas.toDataURL('image/jpeg', 0.7), duration: video.duration });
      };
      video.onerror = () => resolve({ thumbnail: null, duration: 0 });
      video.src = URL.createObjectURL(file);
    });
  };

  const handleFileSelect = async (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      const res = await generateThumbnail(selected);
      if (res.thumbnail) setThumbnailUrl(res.thumbnail);
      if (res.duration) setDuration(res.duration);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title) return;

    setUploading(true);
    setPhase('uploading');
    setProgress(0);
    setErrorMsg('');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    if (thumbnailUrl) formData.append('thumbnailBase64', thumbnailUrl);
    if (duration > 0) formData.append('duration', duration);
    formData.append('video', file);

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/video/upload', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        // onUploadProgress tracks data sent from browser → backend
        // Once it hits 100%, backend is still uploading to R2 (processing phase)
        onUploadProgress: (e) => {
          const pct = Math.round((e.loaded * 100) / e.total);
          setProgress(pct);
          if (pct === 100) {
            // Data fully received by backend, now it's being committed to R2
            setPhase('processing');
          }
        }
      });

      // axios.post resolves only after the backend fully saves to R2 & DB
      setPhase('done');
      setTimeout(() => navigate('/library'), 2500);
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.error || 'Upload failed. Please try again.';
      setErrorMsg(msg);
      setPhase('error');
    } finally {
      setUploading(false);
    }
  };

  // ── Success screen ──────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[calc(100vh-4rem)]">
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle size={56} className="text-green-400" />
          </div>
          <div className="absolute inset-0 rounded-full border-4 border-green-500/40 animate-ping" />
        </div>
        <h2 className="text-3xl font-bold mb-2 text-white">Upload Complete!</h2>
        <p className="text-gray-400 mb-1">Your video has been saved to Cloudflare R2.</p>
        <p className="text-gray-500 text-sm">Redirecting to your library…</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto w-full">
      <h1 className="text-3xl font-bold mb-8">Upload Video</h1>

      <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700">
        <form onSubmit={handleUpload} className="flex flex-col gap-6">

          {/* Drop zone */}
          <label className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors bg-gray-900/50 ${uploading ? 'opacity-50 pointer-events-none border-gray-700' : 'border-gray-600 hover:border-blue-500'}`}>
            <UploadIcon size={48} className="text-gray-400 mb-4" />
            <p className="text-gray-300 font-medium mb-1">Click to select or drag & drop a video</p>
            <p className="text-gray-500 text-sm mb-4">MP4, WebM up to 500MB</p>
            <input type="file" accept="video/*" className="hidden" onChange={handleFileSelect} disabled={uploading} />
            {file && (
              <div className="mt-4 flex flex-col items-center gap-2">
                {thumbnailUrl && <img src={thumbnailUrl} alt="Thumbnail preview" className="w-32 rounded-lg border border-gray-600 shadow-md" />}
                <p className="text-green-400 font-medium text-sm">✓ {file.name}</p>
              </div>
            )}
          </label>

          {/* ── Upload progress bar (browser → backend) ── */}
          {phase === 'uploading' && (
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Uploading to server…</span>
                <span className="font-bold text-blue-400">{progress}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all duration-300 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* ── Processing phase (backend → R2 commit) ── */}
          {phase === 'processing' && (
            <div className="flex items-center gap-3 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <Loader2 size={22} className="text-yellow-400 animate-spin flex-shrink-0" />
              <div>
                <p className="text-yellow-300 font-semibold text-sm">Saving to Cloudflare R2…</p>
                <p className="text-yellow-500/70 text-xs mt-0.5">Your video is being committed to cloud storage. Please wait.</p>
              </div>
            </div>
          )}

          {/* ── Error message ── */}
          {phase === 'error' && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">
              ⚠️ {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Title <span className="text-red-400">*</span></label>
            <input
              type="text"
              required
              placeholder="Add a title that describes your video"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
              value={title}
              onChange={e => setTitle(e.target.value)}
              disabled={uploading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
              disabled={uploading}
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
            <textarea
              rows="4"
              placeholder="Tell viewers about your video"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 transition-colors resize-none disabled:opacity-50"
              value={description}
              onChange={e => setDescription(e.target.value)}
              disabled={uploading}
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-700">
            <button
              type="submit"
              disabled={!file || !title || uploading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-10 rounded-lg transition-colors flex items-center gap-2"
            >
              {phase === 'uploading' && <><Loader2 size={18} className="animate-spin" /> Uploading {progress}%</>}
              {phase === 'processing' && <><Loader2 size={18} className="animate-spin" /> Saving to Cloud…</>}
              {(phase === 'idle' || phase === 'error') && 'Publish'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default Upload;
