import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { SpinnerIcon } from './components/Icons.jsx';
import Login from './pages/Login.jsx';
import Browse from './pages/Browse.jsx';
import Admin from './pages/Admin.jsx';
import Navbar from './components/Navbar.jsx';

function FullScreenLoader() {
  return (
    <div className="flex h-screen items-center justify-center">
      <SpinnerIcon className="h-8 w-8 text-brand-600" />
    </div>
  );
}

function Protected({ children, adminOnly }) {
  const { user, loading, isAdmin } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen">
      {user && <Navbar />}
      <Routes>
        <Route
          path="/login"
          element={loading ? <FullScreenLoader /> : user ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="/"
          element={
            <Protected>
              <Browse />
            </Protected>
          }
        />
        <Route
          path="/folder/:id"
          element={
            <Protected>
              <Browse />
            </Protected>
          }
        />
        <Route
          path="/admin"
          element={
            <Protected adminOnly>
              <Admin />
            </Protected>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
