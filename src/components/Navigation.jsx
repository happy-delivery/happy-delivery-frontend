import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="bg-background-light border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <span className="text-2xl font-bold text-dark">HAPPY DELIVERY</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/rewards"
              className="text-dark hover:text-dark-800 font-medium transition-colors"
            >
              Rewards
            </Link>
            <Link
              to="/profile"
              className="text-dark hover:text-dark-800 font-medium transition-colors"
            >
              Profile
            </Link>
            <Link
              to="/delivery-partner"
              className="text-dark hover:text-dark-800 font-medium transition-colors"
            >
              Ready
            </Link>
            <button
              onClick={() => {
                if (window.location.pathname === '/') {
                  scrollToSection('find-partner-section');
                } else {
                  navigate('/');
                  setTimeout(() => scrollToSection('find-partner-section'), 100);
                }
              }}
              className="text-dark hover:text-dark-800 font-medium transition-colors"
            >
              Find Partner
            </button>

            {!user && (
              <Link
                to="/get-started"
                className="btn-primary px-6 py-2"
              >
                Get started
              </Link>
            )}

            {user && (
              <button
                onClick={handleLogout}
                className="text-dark hover:text-dark-800 font-medium transition-colors"
              >
                Logout
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden p-2">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu (hidden by default) */}
      <div className="md:hidden hidden bg-white border-t border-gray-200">
        <div className="px-4 py-3 space-y-3">
          <Link
            to="/rewards"
            className="block text-dark hover:text-dark-800 font-medium"
          >
            Rewards
          </Link>
          <Link
            to="/profile"
            className="block text-dark hover:text-dark-800 font-medium"
          >
            Profile
          </Link>
          <Link
            to="/delivery-partner"
            className="block text-dark hover:text-dark-800 font-medium"
          >
            Ready
          </Link>
          <button
            onClick={() => scrollToSection('find-partner-section')}
            className="block text-left text-dark hover:text-dark-800 font-medium w-full"
          >
            Find Partner
          </button>
          {!user && (
            <Link
              to="/get-started"
              className="block text-dark hover:text-dark-800 font-medium"
            >
              Get started
            </Link>
          )}
          {user && (
            <button
              onClick={handleLogout}
              className="block text-left text-dark hover:text-dark-800 font-medium w-full"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;

