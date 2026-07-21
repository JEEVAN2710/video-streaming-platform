const LiveStream = require('../models/LiveStream');

module.exports = (io) => {
  // Mapping streamId to a Set of viewer socket IDs
  const streamViewers = new Map();
  // Mapping socket ID to streamId they are broadcasting
  const broadcasters = new Map();

  io.on('connection', (socket) => {
    
    // Join a specific stream room
    socket.on('join-stream', async (streamId) => {
      socket.join(streamId);
      if (!streamViewers.has(streamId)) {
        streamViewers.set(streamId, new Set());
      }
      streamViewers.get(streamId).add(socket.id);

      // Notify everyone in the room about the updated viewer count
      io.to(streamId).emit('viewer-count', streamViewers.get(streamId).size);
      
      // Update DB viewer count periodically or here (simplification: just emit real-time)
      try {
         await LiveStream.findByIdAndUpdate(streamId, { viewers: streamViewers.get(streamId).size });
      } catch(e) {}
    });

    // Broadcaster registers their stream
    socket.on('register-broadcaster', (streamId) => {
      broadcasters.set(socket.id, streamId);
      socket.join(streamId); // Broadcaster joins their own room
      socket.broadcast.emit('new-live-stream', streamId);
    });

    // WebRTC Signaling
    socket.on('offer', ({ targetId, offer, streamId }) => {
      socket.to(targetId).emit('offer', { senderId: socket.id, offer });
    });

    socket.on('answer', ({ targetId, answer }) => {
      socket.to(targetId).emit('answer', { senderId: socket.id, answer });
    });

    socket.on('ice-candidate', ({ targetId, candidate }) => {
      socket.to(targetId).emit('ice-candidate', { senderId: socket.id, candidate });
    });

    socket.on('watcher', ({ streamId }) => {
      // Find the broadcaster socket for this stream
      let broadcasterSocketId = null;
      for (const [sockId, sId] of broadcasters.entries()) {
        if (sId === streamId) {
          broadcasterSocketId = sockId;
          break;
        }
      }

      if (broadcasterSocketId) {
        console.log(`[Socket] Routing watcher ${socket.id} → broadcaster ${broadcasterSocketId}`);
        socket.to(broadcasterSocketId).emit('watcher', socket.id);
      } else {
        console.log(`[Socket] No broadcaster found for stream ${streamId}`);
      }
    });

    // Broadcaster manually stopped the stream
    socket.on('broadcaster-stopped', (streamId) => {
      io.to(streamId).emit('stream-ended');
      broadcasters.delete(socket.id);
      LiveStream.findByIdAndUpdate(streamId, { isLive: false, viewers: 0, endedAt: new Date() }, { new: true })
        .populate('streamer', 'username avatar')
        .then((stream) => {
          io.emit('live-stream-ended', { _id: streamId, endedAt: stream?.endedAt || new Date(), stream });
        })
        .catch(() => {});
    });

    // Leave Stream
    socket.on('leave-stream', (streamId) => {
      leaveStreamRoom(socket, streamId);
    });

    socket.on('chat-message', async ({ streamId, username, text }) => {
      io.to(streamId).emit('chat-message', { username, text, timestamp: new Date() });
      // Optionally save to DB
      try {
        await LiveStream.findByIdAndUpdate(streamId, {
          $push: { comments: { username, text } }
        });
      } catch (err) {
        console.error('Failed to save comment', err);
      }
    });

    socket.on('stream-like', async (streamId) => {
      io.to(streamId).emit('stream-like');
      try {
        await LiveStream.findByIdAndUpdate(streamId, { $inc: { likes: 1 } });
      } catch (err) {
        console.error('Failed to save like', err);
      }
    });

    socket.on('disconnect', async () => {
      // Remove from all stream viewers tracking
      for (const [streamId, viewers] of streamViewers.entries()) {
        if (viewers.has(socket.id)) {
          leaveStreamRoom(socket, streamId);
        }
      }

      // If it was a broadcaster, notify room
      if (broadcasters.has(socket.id)) {
        const streamId = broadcasters.get(socket.id);
        io.to(streamId).emit('stream-ended');
        broadcasters.delete(socket.id);
        // Clean up DB
        LiveStream.findByIdAndUpdate(streamId, { isLive: false, viewers: 0, endedAt: new Date() }, { new: true })
          .populate('streamer', 'username avatar')
          .then((stream) => {
            io.emit('live-stream-ended', { _id: streamId, endedAt: stream?.endedAt || new Date(), stream });
          })
          .catch(() => {});
      }
    });

    function leaveStreamRoom(sock, streamId) {
      sock.leave(streamId);
      if (streamViewers.has(streamId)) {
        const viewers = streamViewers.get(streamId);
        viewers.delete(sock.id);
        io.to(streamId).emit('viewer-count', viewers.size);
        LiveStream.findByIdAndUpdate(streamId, { viewers: viewers.size }).catch(() => {});
      }
    }
  });
};
