import { useState, useEffect, useContext, createContext } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { authAPI, userAPI } from '../services/api';
import type { User } from '../types';

interface AuthContextType {
  user: SupabaseUser | null;
  profile: User | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, displayName: string) => Promise<any>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    authAPI.getCurrentUser().then((user) => {
      setUser(user);
      if (user) {
        loadUserProfile(user.id);
        checkAdminStatus(user.id);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          await loadUserProfile(session.user.id);
          await checkAdminStatus(session.user.id);
        } else {
          setProfile(null);
          setIsAdmin(false);
        }
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const loadUserProfile = async (userId: string) => {
    const { data } = await userAPI.getUserProfile(userId);
    if (data) {
      setProfile(data);
    }
  };

  const checkAdminStatus = async (userId: string) => {
    const admin = await userAPI.isAdmin(userId);
    setIsAdmin(admin);
  };

  const signIn = async (email: string, password: string) => {
    const result = await authAPI.signIn(email, password);
    if (result.data?.user) {
      await loadUserProfile(result.data.user.id);
      await checkAdminStatus(result.data.user.id);
    }
    return result;
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    const result = await authAPI.signUp(email, password, displayName);
    return result;
  };

  const signOut = async () => {
    await authAPI.signOut();
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  };

  const updateProfile = async (updates: Partial<User>) => {
    const result = await authAPI.updateProfile(updates);
    if (result.data) {
      setProfile(result.data);
    }
    return result;
  };

  const value: AuthContextType = {
    user,
    profile,
    isAdmin,
    loading,
    signIn,
    signUp,
    signOut,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};