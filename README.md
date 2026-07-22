# Video Streaming Platform

A modern, high-performance, full-stack video streaming and live-broadcasting application built with the **MERN** stack (MongoDB, Express.js, React.js, Node.js).

This platform provides YouTube-like Video-On-Demand (VOD) playback, direct-to-cloud video uploading (Cloudflare R2), automated client-side thumbnail generation & video duration extraction, real-time WebSocket state synchronization (Socket.io), and ultra-low-latency WebRTC live stream broadcasting.

---

## 📋 Table of Contents
1. [System Architecture](#-system-architecture)
2. [Features Overview](#-features-overview)
3. [Technology Stack](#-technology-stack)
4. [Project Structure](#-project-structure)
5. [Environment Variables](#-environment-variables)
6. [Detailed Code & Architecture Breakdown](#-detailed-code--architecture-breakdown)
   - [Backend Architecture (Server)](#backend-architecture-server)
   - [Frontend Architecture (Client)](#frontend-architecture-client)
7. [Real-time Socket.io & WebRTC Engine](#-real-time-socketio--webrtc-engine)
8. [How to Run Locally](#-how-to-run-locally)

---

## 🏗️ System Architecture

```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│                                FRONTEND (React + Vite)                            │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌───────────────────┐  │
│  │ AuthContext  │   │ SocketContext│   │  useWebRTC   │   │ Tailwind / Lucide │  │
│  └──────┬───────┘   └──────┬───────┘   └──────┬───────┘   └───────────────────┘  │
└─────────┼──────────────────┼──────────────────┼──────────────────────────────────┘
          │ REST API         │ WebSockets       │ Peer-to-Peer Media (WebRTC)
          ▼                  ▼                  ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                                BACKEND (Node.js + Express)                       │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌───────────────────┐  │
│  │ Express API  │   │  Socket.io   │   │ Multer + S3  │   │ Custom Logger     │  │
│  └──────┬───────┘   └──────┬───────┘   └──────┬───────┘   └───────────────────┘  │
└─────────┼──────────────────┼──────────────────┼──────────────────────────────────┘
          │ Mongoose         │ Signaling        │ Direct Stream / Range Requests
          ▼                  ▼                  ▼
┌───────────────────┐      ┌──────────────────────────┐      ┌─────────────────────┐
│  MongoDB Atlas    │      │ WebRTC Peer Connections  │      │ Cloudflare R2 (S3)  │
│ (User,Video,Live) │      │ (Broadcaster ↔ Viewers)  │      │  (Video Storage)    │
└───────────────────┘      └──────────────────────────┘      └─────────────────────┘
```

---

## 🚀 Features Overview

### 📺 Viewers
- **Video Player:** HTML5 Video Player with HTTP 206 Range seeking (fast scrubbing without full video download).
- **Home & Explore:** Browse trending uploads, live streams, and category-filtered content (`Gaming`, `Music`, `Technology`, etc.).
- **Live Streams:** Real-time WebRTC stream playback with live chat and viewer counts.
- **Interactions:** Like videos, subscribe to creators, track view counts, and copy shareable links.
- **Session-Based View Counting:** Prevents inflated view counts on page reloads using browser session storage.

### 🎥 Creators (Streamers)
- **Direct Cloud Upload:** Multipart streaming upload directly to Cloudflare R2 (supports up to 500MB video files).
- **Auto-Thumbnail & Duration Capture:** Client-side HTML5 Video & Canvas frame capture at 1s and instant duration metadata extraction.
- **Live Broadcast Studio:** Broadcast webcam or screen share (`getDisplayMedia`) via WebRTC.
- **Active Stream Recovery:** Automatic restoration of active streams if the streamer accidentally closes or refreshes the Dashboard.
- **Content Dashboard ("My Content"):** Manage videos/streams, edit metadata, upload custom thumbnails, or delete content.

### 🛡️ Administrators
- **Admin Control Center:** Universal edit & delete capabilities across all videos, live streams, and user accounts.
- **Platform Analytics:** Real-time metrics for total users, uploaded videos, active streams, and total views.

---

## 🛠️ Technology Stack

| Domain | Technology | Description |
|---|---|---|
| **Frontend** | React 18 (Vite) | High-performance SPA frontend |
| **Styling** | Tailwind CSS & Lucide Icons | Modern dark-mode UI system |
| **State & Context** | React Context API | Global Auth & Socket state management |
| **Real-time** | Socket.io-client | Real-time WebSocket synchronization |
| **Streaming Engine** | WebSockets + WebRTC API | Low-latency P2P live broadcasting |
| **Backend** | Node.js & Express.js | REST API & WebSockets server |
| **Database** | MongoDB & Mongoose ORM | Document storage for users, videos, & streams |
| **Cloud Storage** | Cloudflare R2 + AWS SDK v3 | S3-compatible object storage for MP4 files |
| **Upload Pipeline** | Multer-S3 | Direct streaming multipart uploads |
| **Security** | JWT & Bcrypt | Token authentication & password hashing |

---

## 📁 Project Structure

```text
video-streaming-platform/
├── client/                          # React Frontend (Vite)
│   ├── public/                      # Static assets & icons
│   ├── src/
│   │   ├── assets/                  # Images and static SVG graphics
│   │   ├── components/              # Reusable UI Components
│   │   │   ├── Navbar.jsx           # Top header navigation & user dropdown
│   │   │   ├── Sidebar.jsx          # Role-restricted collapsible navigation
│   │   │   ├── VideoCard.jsx        # Video thumbnail card with duration badge
│   │   │   └── LiveCard.jsx         # Live stream thumbnail card with viewer count
│   │   ├── contexts/                # React Context Providers
│   │   │   ├── AuthContext.jsx      # Authentication & user state provider
│   │   │   └── SocketContext.jsx    # Socket.io connection & token sync
│   │   ├── hooks/                   # Custom React Hooks
│   │   │   └── useWebRTC.js         # Broadcaster & viewer WebRTC peer connection logic
│   │   ├── pages/                   # Application Views
│   │   │   ├── Home.jsx             # Landing page with real-time live & video feeds
│   │   │   ├── Explore.jsx          # Category-filtered video grid
│   │   │   ├── Watch.jsx            # Video player page with likes & recommendations
│   │   │   ├── Live.jsx             # Live stream viewing page with chat & RTC player
│   │   │   ├── Upload.jsx           # Video upload page with auto-thumbnail capture
│   │   │   ├── Dashboard.jsx        # Streamer studio (Camera & Screen broadcast)
│   │   │   ├── MyContent.jsx        # Creator content manager & edit modal
│   │   │   ├── Library.jsx          # Accordion-categorized user library
│   │   │   ├── Profile.jsx          # User profile & password update form
│   │   │   ├── Admin.jsx            # Admin control dashboard
│   │   │   ├── Login.jsx            # Auth login with show/hide password toggle
│   │   │   └── Register.jsx         # User registration form
│   │   ├── App.jsx                  # Main router & protected route guards
│   │   ├── main.jsx                 # Application entrypoint
│   │   └── index.css                # Global Tailwind CSS configuration
│   ├── package.json
│   └── vite.config.js               # Proxy setup & Basic SSL configuration
│
└── server/                          # Node.js Express Backend
    ├── config/
    │   └── s3.js                    # AWS SDK v3 S3Client & Multer-S3 setup
    ├── controllers/                 # Express API Controllers
    │   ├── admin.js                 # Admin management logic
    │   ├── auth.js                  # Auth register, login, password updates
    │   ├── live.js                  # Live stream CRUD & active stream recovery
    │   ├── user.js                  # Profile stats & subscriptions
    │   └── video.js                 # Video upload, streaming, likes, views
    ├── logs/                        # Date-partitioned error logs (YYYY-MM-DD/error.txt)
    ├── middleware/                  # Express Middlewares
    │   ├── adminAuth.js             # Role verification (admin only)
    │   └── auth.js                  # JWT token verification
    ├── models/                      # Mongoose Database Schemas
    │   ├── LiveStream.js            # LiveStream schema
    │   ├── User.js                  # User schema with bcrypt methods
    │   └── Video.js                 # Video schema
    ├── routes/                      # API Route Definitions
    │   ├── admin.js                 # /api/admin routes
    │   ├── auth.js                  # /api/auth routes
    │   ├── live.js                  # /api/live routes
    │   ├── user.js                  # /api/user routes
    │   └── video.js                 # /api/video routes
    ├── socket/                      # WebSocket Handlers
    │   └── index.js                 # WebRTC signaling & real-time room events
    ├── utils/                       # Utility Functions
    │   └── logger.js                # Formatted error logger
    ├── server.js                    # Server startup, Express setup, Socket.io
    └── package.json
```

---

## ⚙️ Environment Variables

### Server (`server/.env`)
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/videoStreaming
JWT_SECRET=your_jwt_secret_key

# Cloudflare R2 / AWS S3 Credentials
R2_ACCOUNT_ID=your_cloudflare_account_id
R2_ACCESS_KEY_ID=your_r2_access_key_id
R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
R2_BUCKET_NAME=video-streaming
```

### Client (`client/.env`)
```env
VITE_API_URL=http://localhost:5000
```

---

## 🔍 Detailed Code & Architecture Breakdown

### Backend Architecture (Server)

#### 1. `server/server.js` - Application Entrypoint
- Initializes Express server and HTTP server instance.
- Configures CORS middleware and increases JSON/UrlEncoded payload body limits to `50mb` (`express.json({ limit: '50mb' })`) to accommodate Base64 image payloads during thumbnail edits.
- Binds Socket.io instance to the HTTP server and registers `app.set('io', io)` so Express route controllers can trigger global real-time socket broadcasts.
- Connects to MongoDB via Mongoose and mounts routes under `/api/auth`, `/api/video`, `/api/live`, `/api/admin`, and `/api/user`.

#### 2. `server/config/s3.js` - Cloud Storage Setup
- Instantiates `S3Client` from `@aws-sdk/client-s3` targeting the Cloudflare R2 endpoint URL (`https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`).
- Configures `multer-s3` storage engine. Videos stream directly from client multipart form requests into Cloudflare R2 without being cached on the local server disk, preventing disk overflow errors.
- Generates collision-free key names using `Date.now() + '-' + sanitized_filename`.

#### 3. `server/models/` - Mongoose Data Models
- **`User.js`**: Defines fields for `username`, `email`, `password`, `role` (`user`, `streamer`, `admin`), `avatar`, and `subscribers`. Features a Mongoose pre-save hook using `bcrypt.hash` (salt rounds = 10) and an instance method `comparePassword`.
- **`Video.js`**: Fields for `title`, `description`, `category` (10 curated categories), `thumbnail` (Base64 string), `filename` (R2 object key), `uploader` (ref to User), `uploadDate`, `views`, `likes`, `likedBy` (array of User refs), and `duration` (in seconds).
- **`LiveStream.js`**: Fields for `title`, `streamer` (ref to User), `isLive` (boolean flag), `startedAt`, `endedAt`, `viewers`, `likes`, and `comments` array.

#### 4. `server/controllers/video.js` - Video Processing Logic
- `uploadVideo`: Extracts multipart video file metadata, title, description, category, client-generated Base64 thumbnail, and calculated duration (in seconds), then creates a new Video document.
- `streamVideo`: Handles Range-based video playback. Constructs `GetObjectCommand` targeting Cloudflare R2. Checks if `req.headers.range` exists before attaching `Range` to avoid sending `range: undefined` to Cloudflare. Pipes `response.Body` directly to the client response stream.
- `addView`: Increments video views by 1 and emits a global `video-updated` Socket.io event with the new view count.
- `likeVideo`: Toggles user ID in the `likedBy` array, adjusts `likes` count, and emits `video-updated`.
- `updateVideo`: Updates video fields and emits `video-updated` so client cards update live across all open browser tabs.

#### 5. `server/controllers/live.js` - Stream & Recovery Management
- `startStream`: Closes any existing orphaned streams for the user, creates a new `LiveStream` with `isLive: true`, and emits `live-stream-started` globally over WebSockets.
- `getMyActiveStream`: Endpoint called by the creator dashboard on mount to recover an active broadcast if the page was refreshed.
- `endStream`: Sets `isLive: false`, records `endedAt` timestamp, and emits `live-stream-ended` globally.

#### 6. `server/socket/index.js` - Real-time Socket & WebRTC Signaling
- Manages Socket.io rooms and connections.
- **WebRTC Signaling Handlers**: Relays P2P negotiation messages between broadcasters and viewers:
  - `register-broadcaster`: Registers socket ID as broadcaster for a room.
  - `watcher`: Notifies broadcaster that a new viewer wants to watch.
  - `offer` / `answer` / `ice-candidate`: Relays WebRTC session descriptions and ICE network candidates between specific socket IDs.
- **Disconnect Cleanup**: If a broadcaster disconnects or closes their tab, updates DB (`isLive: false`), notifies room viewers via `stream-ended`, and emits `live-stream-ended` globally.

#### 7. `server/utils/logger.js` - Formatted Error Tracker
- Generates date-partitioned log directories (`server/logs/YYYY-MM-DD/error.txt`).
- Formats log entries cleanly:
  ```text
  Timestamp : 16:00:23
  Context   : Upload Controller
  Exception : Error: Connection timeout
  Stack Trace: ...
  ----------------------------------------
  ```

---

### Frontend Architecture (Client)

#### 1. `client/src/contexts/AuthContext.jsx` & `SocketContext.jsx`
- **`AuthContext`**: Manages current user state, JWT tokens, login, logout, and initial `/api/auth/me` verification.
- **`SocketContext`**: Instantiates a single persistent Socket.io connection configured with `transports: ['polling', 'websocket']`. Dynamically updates `socket.auth.token` on user state changes without requiring page reloads.

#### 2. `client/src/hooks/useWebRTC.js` - P2P Streaming Engine
- Encapsulates WebRTC browser logic for both Broadcasters and Viewers.
- **Broadcaster Side**: Captures media stream via `navigator.mediaDevices.getUserMedia` (Camera) or `getDisplayMedia` (Screen Share). Manages a map of `RTCPeerConnection` objects for connected viewers. Creates WebRTC offers upon receiving `watcher` signals.
- **Viewer Side**: Listens for broadcaster `offer`, generates `answer`, attaches incoming remote media tracks (`e.streams[0]`) to the `<video>` player element.
- **ICE State Stability**: Robustly ignores transient `'disconnected'` ICE state changes during handshakes and only closes/reconnects connections if the state enters `'failed'`.

#### 3. `client/src/pages/Upload.jsx` - Automated Asset Extraction
- Client-side pre-processing pipeline before upload:
  1. Creates a temporary hidden `<video>` element from the selected local file (`URL.createObjectURL`).
  2. Extracts exact video `duration` in seconds once `onloadeddata` fires.
  3. Seeks to 1 second and draws the frame onto a hidden `<canvas>` to export a compressed JPEG Base64 thumbnail string.
  4. Appends all metadata to `FormData` and posts to `/api/video/upload` with two-stage progress UI (Browser → Server % and Server → Cloud R2 commit).

#### 4. `client/src/pages/Dashboard.jsx` - Broadcaster Studio
- Streamer control panel.
- On mount, calls `/api/live/my-active-stream`. If an active stream exists, displays a floating alert allowing the streamer to resume broadcasting to the active stream without creating a duplicate record.
- Provides real-time camera/screen broadcasting controls, local video preview, viewer count badge, and broadcaster live chat.

#### 5. `client/src/pages/Home.jsx` & `Explore.jsx` - Real-time Feeds
- Displays live streams, trending uploads, and past broadcasts.
- Subscribes to Socket.io events (`video-updated`, `live-stream-started`, `live-stream-ended`).
- When any user views/likes a video, or when a streamer goes live/ends a stream, card metrics and status badges update **instantly across all open browser screens without refreshing**.

#### 6. `client/src/pages/MyContent.jsx` - Creator Management
- Manage uploaded videos and past broadcasts.
- Features a modal to edit titles, descriptions, categories, and upload custom thumbnails.
- Automatically detects old videos missing duration metadata and silently backfills their durations in MongoDB.

#### 7. `client/src/pages/Login.jsx`, `Register.jsx`, & `Profile.jsx`
- Features password show/hide eye toggle buttons (`Eye` / `EyeOff`).
- Live `X/15` character counters with length validation (Usernames 3-15 chars, Passwords 6-15 chars).

---

## ⚡ Real-Time Socket.io & WebRTC Engine

### Real-Time Socket Events Flow

```text
 Client (Viewer / Streamer)                 Server (Socket.io / Express)
     │                                                    │
     ├────────── HTTP POST /api/live/start ──────────────►│ (Saves LiveStream document)
     │                                                    │ Emits 'live-stream-started'
     │◄───────── Socket Event: 'live-stream-started' ─────┤ (All Home screens update live)
     │                                                    │
     ├────────── Socket Event: 'watcher' ────────────────►│ (Relays to Broadcaster)
     │◄───────── Socket Event: 'offer' ───────────────────┤ (Relays to Viewer)
     ├────────── Socket Event: 'answer' ─────────────────►│ (Relays to Broadcaster)
     ├────────── ICE Candidate Exchange ─────────────────►│ (Establishes P2P Connection)
     │                                                    │
     │   ==============================================   │
     │   === WebRTC Media Stream (Direct P2P Audio/Video) ===
     │   ==============================================   │
     │                                                    │
     ├────────── HTTP POST /api/video/:id/like ──────────►│ (Updates DB)
     │                                                    │ Emits 'video-updated'
     │◄───────── Socket Event: 'video-updated' ───────────┤ (Card like counts update live)
```

---

## 🚦 How to Run Locally

### 1. Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB** (Running locally or a MongoDB Atlas cluster)
- **Cloudflare R2 Bucket** (Or AWS S3 bucket with API keys)

### 2. Installation
Clone the repository and install dependencies for both server and client:

```bash
# Install Server Dependencies
cd server
npm install

# Install Client Dependencies
cd ../client
npm install
```

### 3. Configure Environment Variables
Create `.env` files in both directories as shown in the [Environment Variables](#-environment-variables) section.

### 4. Start the Application

**Terminal 1 (Backend Server):**
```bash
cd server
node server.js
```
*The server will start on `http://localhost:5000` and connect to MongoDB.*

**Terminal 2 (Frontend Client):**
```bash
cd client
npm run dev
```
*The React application will launch at `https://localhost:5173` (or `http://localhost:5173`).*

---

## 📄 License
This project is open-source and available under the [ISC License](LICENSE).
