import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Watch from './pages/Watch';
import Live from './pages/Live';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Explore from './pages/Explore';
import Library from './pages/Library';
import MyContent from './pages/MyContent';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  return children;
};

function AppContent() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      <div className="flex flex-col flex-1 w-full">
        {!isAuthPage && <Navbar />}
        <div className="flex flex-1 overflow-hidden">
          {!isAuthPage && <Sidebar />}
          <main className="flex-1 overflow-y-auto">
            <Routes>
              <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/watch/:id" element={<Watch />} />
              <Route path="/live/:id" element={<Live />} />
              <Route path="/explore" element={<Explore />} />

              {/* Protected Routes */}
              <Route path="/library" element={<ProtectedRoute allowedRoles={['streamer', 'admin']}><Library /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['streamer', 'admin']}><Dashboard /></ProtectedRoute>} />
              <Route path="/upload" element={<ProtectedRoute allowedRoles={['streamer', 'admin']}><Upload /></ProtectedRoute>} />
              <Route path="/my-content" element={<ProtectedRoute allowedRoles={['streamer', 'admin']}><MyContent /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><Admin /></ProtectedRoute>} />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
