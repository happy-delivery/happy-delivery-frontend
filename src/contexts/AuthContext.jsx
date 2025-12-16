import { createContext, useContext, useState, useEffect } from 'react';
import { supabase, db } from '../utils/supabase';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Listen to authentication state changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        loadUserData(session.user.id);
      } else {
        setUser(null);
        setUserData(null);
        setLoading(false);
      }
    });

    // Listen to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        await loadUserData(session.user.id);
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load user data from database
  const loadUserData = async (userId) => {
    try {
      const userData = await db.users.get(userId);
      if (userData) {
        setUserData(userData);
      }
    } catch (err) {
      console.error('Error fetching user data:', err);
      // User might not exist yet, that's okay
    }
  };

  // Sign up function
  const signup = async (email, password, fullName, phone) => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:65',message:'signup entry',data:{email,hasFullName:!!fullName,hasPhone:!!phone},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    try {
      setError(null);
      setLoading(true);

      // Create user with email and password
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
          },
        },
      });

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:80',message:'signup auth result',data:{hasUser:!!authData.user,userId:authData.user?.id,errorCode:authError?.code,errorMessage:authError?.message,emailConfirmed:authData.user?.email_confirmed_at},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion

      if (authError) throw authError;
      if (!authData.user) throw new Error('Failed to create user');

      // User profile is automatically created by database trigger
      // Wait and retry fetching the user profile (trigger may take a moment)
      let createdUser = null;
      for (let i = 0; i < 5; i++) {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:88',message:'signup profile fetch attempt',data:{attempt:i+1,userId:authData.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
        // #endregion
        await new Promise(resolve => setTimeout(resolve, 500));
        try {
          createdUser = await db.users.get(authData.user.id);
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:92',message:'signup profile found',data:{attempt:i+1,hasUser:!!createdUser,userId:authData.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
          // #endregion
          break;
        } catch (err) {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:94',message:'signup profile fetch error',data:{attempt:i+1,errorMessage:err.message,errorCode:err.code,userId:authData.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
          // #endregion
          if (i === 4) {
            // Last attempt failed, create profile manually as fallback
            console.warn('Trigger did not create profile, creating manually');
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:97',message:'signup manual profile create',data:{userId:authData.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
            // #endregion
            try {
              createdUser = await db.users.create({
                id: authData.user.id,
                email,
                full_name: fullName,
                phone,
                reward_points: 0,
                total_deliveries: 0,
                total_requests: 0,
                rating: 0,
              });
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:108',message:'signup manual create success',data:{userId:authData.user.id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
              // #endregion
            } catch (createErr) {
              console.error('Failed to create user profile:', createErr);
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:110',message:'signup manual create failed',data:{userId:authData.user.id,errorMessage:createErr.message,errorCode:createErr.code},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
              // #endregion
              // Set basic data anyway
              createdUser = {
                id: authData.user.id,
                email,
                full_name: fullName,
                phone,
                reward_points: 0,
                total_deliveries: 0,
                total_requests: 0,
                rating: 0,
              };
            }
          }
        }
      }
      
      if (createdUser) {
        setUserData(createdUser);
      }
      setUser(authData.user);

      return { success: true };
    } catch (err) {
      console.error('Signup error:', err);
      const errorMessage = err.message || 'Failed to create account';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Login function
  const login = async (email, password) => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:143',message:'login entry',data:{email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    try {
      setError(null);
      setLoading(true);

      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:151',message:'login auth result',data:{hasUser:!!authData.user,userId:authData.user?.id,errorCode:authError?.code,errorMessage:authError?.message,hasSession:!!authData.session,emailConfirmed:authData.user?.email_confirmed_at},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion

      if (authError) {
        // Handle email not confirmed error
        if (authError.message.includes('Email not confirmed') || authError.message.includes('email_not_confirmed')) {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/d83df839-e7fb-4bee-b5ba-a175995418c4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'AuthContext.jsx:155',message:'login email not confirmed',data:{email},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
          // #endregion
          throw new Error('Please check your email and click the confirmation link before logging in. If you did not receive an email, please sign up again.');
        }
        throw authError;
      }
      
      if (!authData.user) throw new Error('Failed to login');

      // Fetch user data from database
      await loadUserData(authData.user.id);
      setUser(authData.user);

      return { success: true };
    } catch (err) {
      console.error('Login error:', err);
      const errorMessage = err.message || 'Failed to login';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      const { error: logoutError } = await supabase.auth.signOut();
      if (logoutError) throw logoutError;

      setUser(null);
      setUserData(null);
      return { success: true };
    } catch (err) {
      console.error('Logout error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    }
  };

  // Update user location
  const updateUserLocation = async (lat, lng) => {
    if (!user) return;

    try {
      const updated = await db.users.update(user.id, {
        current_location_lat: lat,
        current_location_lng: lng,
      });

      setUserData((prev) => ({
        ...prev,
        current_location_lat: lat,
        current_location_lng: lng,
      }));
    } catch (err) {
      console.error('Error updating location:', err);
    }
  };

  // Update user availability
  const updateUserAvailability = async (isAvailable) => {
    if (!user) return;

    try {
      const updated = await db.users.update(user.id, {
        is_available: isAvailable,
      });

      setUserData((prev) => ({
        ...prev,
        is_available: isAvailable,
      }));
    } catch (err) {
      console.error('Error updating availability:', err);
    }
  };

  const value = {
    user,
    userData,
    loading,
    error,
    signup,
    login,
    logout,
    updateUserLocation,
    updateUserAvailability,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthContext;
