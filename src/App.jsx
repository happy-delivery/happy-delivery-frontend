import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import './styles/globals.css';

// Placeholder components (to be created)
const Home = () => <div className="min-h-screen bg-background"><h1>Home Page - Coming Soon</h1></div>;
const DeliveryPartner = () => <div className="min-h-screen bg-background"><h1>Delivery Partner Page - Coming Soon</h1></div>;
const Sender = () => <div className="min-h-screen bg-background"><h1>Sender Page - Coming Soon</h1></div>;
const Rewards = () => <div className="min-h-screen bg-background"><h1>Rewards Page - Coming Soon</h1></div>;
const Profile = () => <div className="min-h-screen bg-background"><h1>Profile Page - Coming Soon</h1></div>;
const GetStarted = () => <div className="min-h-screen bg-background"><h1>Get Started Page - Coming Soon</h1></div>;
const CompletionScreen = () => <div className="min-h-screen bg-background"><h1>Completion Screen - Coming Soon</h1></div>;

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/get-started" element={<GetStarted />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/delivery-partner"
            element={
              <ProtectedRoute>
                <DeliveryPartner />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sender"
            element={
              <ProtectedRoute>
                <Sender />
              </ProtectedRoute>
            }
          />
          <Route
            path="/rewards"
            element={
              <ProtectedRoute>
                <Rewards />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/completion"
            element={
              <ProtectedRoute>
                <CompletionScreen />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;

