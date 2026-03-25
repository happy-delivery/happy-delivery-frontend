import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import DeliveryPartner from './pages/DeliveryPartner';
import Sender from './pages/Sender';
import CompletionScreen from './pages/CompletionScreen';
import Rewards from './pages/Rewards';
import Profile from './pages/Profile';
import './styles/globals.css';

const GetStarted = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="max-w-2xl mx-auto px-4 text-center">
      <h1 className="text-h1 font-bold mb-6">Welcome to Happy Delivery</h1>
      <p className="text-lg text-gray-700 mb-8">
        Join our platform to send deliveries or earn by becoming a delivery partner!
      </p>
      <div className="flex gap-4 justify-center">
        <a href="/signup" className="btn-primary px-8 py-3">Sign Up</a>
        <a href="/login" className="btn-secondary px-8 py-3">Login</a>
      </div>
    </div>
  </div>
);

// Inner component so hooks run inside Router + AuthProvider context
function AppRoutes() {
  // Active for the lifetime of the app — shows toasts on network change
  useOnlineStatus();

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/get-started" element={<GetStarted />} />

      {/* Home route */}
      <Route path="/" element={<Home />} />

      {/* Protected Routes — each wrapped in its own ErrorBoundary */}
      <Route
        path="/delivery-partner"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <DeliveryPartner />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />
      <Route
        path="/sender"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <Sender />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />
      <Route
        path="/rewards"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <Rewards />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <Profile />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />
      <Route
        path="/completion"
        element={
          <ProtectedRoute>
            <ErrorBoundary>
              <CompletionScreen />
            </ErrorBoundary>
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
        {/* ToastContainer renders outside Routes so it is always visible */}
        <ToastContainer />
      </AuthProvider>
    </Router>
  );
}

export default App;
