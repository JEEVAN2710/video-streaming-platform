import { useEffect, useRef, useState, useCallback } from 'react';
import { useSocket } from '../contexts/SocketContext';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ]
};

export const useWebRTC = (streamId, isBroadcaster) => {
  const socket = useSocket();
  const [error, setError] = useState('');
  const [isLive, setIsLive] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const peerConnections = useRef({});
  const viewerPC = useRef(null);
  const localStream = useRef(null);
  const streamIdRef = useRef(streamId); // always current

  // Keep ref in sync
  useEffect(() => {
    streamIdRef.current = streamId;
  }, [streamId]);

  // ─── BROADCASTER: start camera/screen ───────────────────────────────────────
  const startStream = useCallback(async (source = 'camera') => {
    // navigator.mediaDevices is only available on localhost or HTTPS
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        'Camera access is blocked. Please open the broadcaster dashboard at http://localhost:5173/dashboard — not the network IP.'
      );
      return;
    }

    try {
      let mediaStream;
      if (source === 'screen') {
        mediaStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      } else {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      }

      localStream.current = mediaStream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = mediaStream;
      }

      setIsLive(true);

      // Tell the server this socket is the broadcaster for this room
      socket.emit('register-broadcaster', streamIdRef.current);
      console.log('[WebRTC] Registered broadcaster for stream:', streamIdRef.current);

      // If user clicks browser's "Stop sharing"
      mediaStream.getVideoTracks()[0].addEventListener('ended', () => {
        stopStream();
      });

    } catch (err) {
      setError(err.message || 'Failed to access camera/microphone');
      console.error('[WebRTC] startStream error:', err);
    }
  }, [socket, streamId]);

  // ─── BROADCASTER: stop stream ────────────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (localStream.current) {
      localStream.current.getTracks().forEach(track => track.stop());
      localStream.current = null;
    }
    Object.values(peerConnections.current).forEach(pc => pc.close());
    peerConnections.current = {};
    setIsLive(false);

    if (socket) {
      socket.emit('broadcaster-stopped', streamId);
    }
  }, [socket, streamId]);

  // ─── VIEWER: join stream ─────────────────────────────────────────────────────
  const joinStream = useCallback(() => {
    if (!socket) return;

    // 1. Join the room (for viewer count + chat)
    socket.emit('join-stream', streamId);

    // 2. Signal to the broadcaster that we want to watch
    socket.emit('watcher', { streamId });

  }, [socket, streamId]);

  // ─── SOCKET EVENT HANDLERS ───────────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    if (isBroadcaster) {
      // ── A new viewer wants to watch ──
      const handleWatcher = async (viewerSocketId) => {
        console.log('[WebRTC] New watcher:', viewerSocketId);
        const pc = new RTCPeerConnection(ICE_SERVERS);
        peerConnections.current[viewerSocketId] = pc;

        // Add our local tracks to the peer connection
        if (localStream.current) {
          localStream.current.getTracks().forEach(track => {
            pc.addTrack(track, localStream.current);
          });
        }

        // Send ICE candidates to this viewer
        pc.onicecandidate = (e) => {
          if (e.candidate) {
            socket.emit('ice-candidate', { targetId: viewerSocketId, candidate: e.candidate });
          }
        };

        pc.oniceconnectionstatechange = () => {
          console.log(`[WebRTC] Broadcaster ICE state (${viewerSocketId}):`, pc.iceConnectionState);
          if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
            pc.close();
            delete peerConnections.current[viewerSocketId];
          }
        };

        // Create and send offer
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('offer', { targetId: viewerSocketId, offer });
        } catch (err) {
          console.error('[WebRTC] Failed to create offer:', err);
        }
      };

      const handleAnswer = ({ senderId, answer }) => {
        const pc = peerConnections.current[senderId];
        if (pc) {
          pc.setRemoteDescription(new RTCSessionDescription(answer))
            .catch(err => console.error('[WebRTC] setRemoteDescription error:', err));
        }
      };

      const handleIceCandidate = ({ senderId, candidate }) => {
        const pc = peerConnections.current[senderId];
        if (pc && candidate) {
          pc.addIceCandidate(new RTCIceCandidate(candidate))
            .catch(err => console.error('[WebRTC] addIceCandidate error:', err));
        }
      };

      socket.on('watcher', handleWatcher);
      socket.on('answer', handleAnswer);
      socket.on('ice-candidate', handleIceCandidate);

      return () => {
        socket.off('watcher', handleWatcher);
        socket.off('answer', handleAnswer);
        socket.off('ice-candidate', handleIceCandidate);
      };

    } else {
      // ── Viewer receives an offer from the broadcaster ──
      const handleOffer = async ({ senderId, offer }) => {
        console.log('[WebRTC] Received offer from broadcaster:', senderId);

        // Close any old connection
        if (viewerPC.current) {
          viewerPC.current.close();
        }

        const pc = new RTCPeerConnection(ICE_SERVERS);
        viewerPC.current = pc;

        pc.onicecandidate = (e) => {
          if (e.candidate) {
            socket.emit('ice-candidate', { targetId: senderId, candidate: e.candidate });
          }
        };

        pc.oniceconnectionstatechange = () => {
          console.log('[WebRTC] Viewer ICE state:', pc.iceConnectionState);
          if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed') {
             console.log('[WebRTC] Connection lost. Attempting to reconnect...');
             if (socket && streamId) {
               socket.emit('watcher', { streamId });
             }
          }
        };

        // When video tracks arrive, attach to the video element
        pc.ontrack = (e) => {
          console.log('[WebRTC] Got remote track!', e.streams);
          if (remoteVideoRef.current && e.streams[0]) {
            remoteVideoRef.current.srcObject = e.streams[0];
          }
        };

        try {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('answer', { targetId: senderId, answer });
        } catch (err) {
          console.error('[WebRTC] Failed to handle offer:', err);
        }
      };

      const handleIceCandidate = ({ senderId, candidate }) => {
        if (viewerPC.current && candidate) {
          viewerPC.current.addIceCandidate(new RTCIceCandidate(candidate))
            .catch(err => console.error('[WebRTC] Viewer addIceCandidate error:', err));
        }
      };

      const handleStreamEnded = () => {
        console.log('[WebRTC] Stream ended');
        if (viewerPC.current) {
          viewerPC.current.close();
          viewerPC.current = null;
        }
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = null;
        }
        setIsLive(false);
      };

      socket.on('offer', handleOffer);
      socket.on('ice-candidate', handleIceCandidate);
      socket.on('stream-ended', handleStreamEnded);

      return () => {
        socket.off('offer', handleOffer);
        socket.off('ice-candidate', handleIceCandidate);
        socket.off('stream-ended', handleStreamEnded);
      };
    }
  }, [socket, isBroadcaster, streamId]);

  return {
    startStream,
    stopStream,
    joinStream,
    localVideoRef,
    remoteVideoRef,
    error,
    isLive,
  };
};
