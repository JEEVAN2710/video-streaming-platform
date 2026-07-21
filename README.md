# Video Streaming Platform

A modern, full-stack video streaming and live-broadcasting platform built with the MERN stack (MongoDB, Express, React, Node.js). 

This platform allows users to watch uploaded videos, interact through likes and views, and tune into live streams. Creators can upload their content directly to cloud storage (Cloudflare R2), auto-generate thumbnails, manage their video libraries, and broadcast live content.

---

## 🚀 Features

### For Viewers
- **Explore & Watch:** Browse videos by category or search, and watch them with a seamless custom video player.
- **Live Streams:** Tune into live broadcasts and interact with streamers.
- **Interactions:** Like videos, track view counts, and see upload times.
- **Library:** Keep track of your watched videos and recommendations.
- **Authentication:** Secure login and registration with JWT.

### For Creators (Streamers)
- **Video Uploading:** Upload MP4/WebM videos directly to Cloudflare R2 cloud storage.
- **Auto-Thumbnails:** Automatically generates a thumbnail preview from the first second of your video during upload.
- **Content Management:** "My Content" dashboard to edit titles/descriptions, manually update thumbnails, or delete past videos and streams.
- **Live Broadcasting:** Start and end live streams with real-time WebSocket (Socket.io) status updates.

### For Administrators
- **Full Control:** Admins have universal rights to edit or delete any user's content across the platform.

---

## 🛠️ Technology Stack

**Frontend (Client)**
- **React.js** (via Vite)
- **Tailwind CSS** (for styling and modern UI)
- **Lucide React** (for icons)
- **Axios** (for API requests)
- **React Router** (for navigation and protected routes)
- **Socket.io-client** (for real-time live stream updates)

**Backend (Server)**
- **Node.js & Express.js**
- **MongoDB** (with Mongoose ORM)
- **Multer & Multer-S3** (for handling multipart form data and streaming file uploads)
- **AWS SDK v3** (configured to connect to Cloudflare R2 for S3-compatible cloud storage)
- **JSON Web Tokens (JWT)** & **Bcrypt** (for secure authentication)
- **Socket.io** (for WebSockets)

---

## 📁 Project Structure

```text
video-streaming-platform/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── components/         # Reusable UI (Navbar, Sidebar, VideoCard, etc.)
│   │   ├── contexts/           # React Context (AuthContext for user state)
│   │   ├── pages/              # Main views (Home, Upload, Profile, MyContent, etc.)
│   │   ├── App.jsx             # Routing configuration and protected routes
│   │   └── index.css           # Global Tailwind styles
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Node/Express Backend
│   ├── config/
│   │   ├── db.js               # MongoDB connection
│   │   └── s3.js               # Cloudflare R2 configuration & Multer upload setup
│   ├── controllers/            # Business logic (auth.js, video.js, live.js, user.js)
│   ├── middleware/             # Express middlewares (auth token verification)
│   ├── models/                 # Mongoose schemas (User, Video, LiveStream)
│   ├── routes/                 # API endpoints mapping to controllers
│   ├── utils/                  # Helper functions (logger)
│   ├── server.js               # Main entry point & Socket.io setup
│   └── package.json
```

---

## ⚙️ Environment Variables

To run this project locally, you will need to set up `.env` files in both the `server` and `client` directories.

### Server (`server/.env`)
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
# Cloudflare R2 / AWS S3 Configuration
R2_ACCESS_KEY_ID=your_r2_access_key
R2_SECRET_ACCESS_KEY=your_r2_secret_key
R2_ENDPOINT=your_r2_endpoint_url
R2_BUCKET_NAME=your_bucket_name
```

### Client (`client/.env`)
```env
VITE_API_URL=http://localhost:5000
```

---

## 🚦 How to Run Locally

1. **Install Dependencies**
   Open two terminal windows.
   - Terminal 1 (Backend): `cd server && npm install`
   - Terminal 2 (Frontend): `cd client && npm install`

2. **Start the Backend**
   - Terminal 1: `cd server && node server.js` (or `npm run dev` if nodemon is configured)
   - The backend runs on `http://localhost:5000`

3. **Start the Frontend**
   - Terminal 2: `cd client && npm run dev`
   - The frontend runs on the local Vite port (usually `http://localhost:5173`)

---

## 🧠 Key Technical Highlights

1. **Direct-to-Cloud Uploading:** Uses `multer-s3` to stream video files directly to Cloudflare R2 without saving them locally on the Node.js server first. This prevents server memory crashes on large files.
2. **Video Range Requests:** The backend streams video playback to the frontend using HTTP `Range` headers. This allows users to seek to different parts of the video instantly without downloading the entire MP4 file.
3. **Frontend Thumbnail Generation:** When a creator uploads a video, the frontend silently creates an invisible HTML5 Canvas, seeks to the 1-second mark of the video, captures the frame, and sends it to the backend as a Base64 string to act as the thumbnail.
4. **WebSocket Integration:** Socket.io handles the `isLive` status. When a streamer starts a broadcast, viewers instantly see the "LIVE" badge appear.
