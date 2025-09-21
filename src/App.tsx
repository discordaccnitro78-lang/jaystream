import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Navbar } from './components/layout/Navbar';
import { Homepage } from './components/pages/Homepage';
import { AuthPage } from './components/pages/AuthPage';
import { ContentDetailPage } from './components/pages/ContentDetailPage';
import { SearchPage } from './components/pages/SearchPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { AdminPanel } from './components/admin/AdminPanel';
import { supabase } from './services/api';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode; adminOnly?: boolean }> = ({ 
  children, 
  adminOnly = false 
}) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-red-500"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth?mode=signin" replace />;
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Content Categories Pages
const MoviesPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <h1 className="text-3xl font-bold mb-8">Films</h1>
        <Homepage contentType="movie" />
      </div>
    </div>
  );
};

const SeriesPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <h1 className="text-3xl font-bold mb-8">Séries</h1>
        <Homepage contentType="series" />
      </div>
    </div>
  );
};

const DocumentariesPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <h1 className="text-3xl font-bold mb-8">Documentaires</h1>
        <Homepage contentType="documentary" />
      </div>
    </div>
  );
};

const WatchlistPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <ProfilePage />
      </div>
    </div>
  );
};

const HistoryPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <ProfilePage />
      </div>
    </div>
  );
};

const SettingsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-6 py-8">
        <ProfilePage />
      </div>
    </div>
  );
};

function AppContent() {
  const { user } = useAuth();

  useEffect(() => {
    // Set up real-time subscriptions for content updates
    if (user) {
      const contentSubscription = supabase
        .channel('content-updates')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'content' 
        }, (payload) => {
          console.log('Content updated:', payload);
          // Refresh content in components as needed
        })
        .subscribe();

      const notificationSubscription = supabase
        .channel(`notifications-${user.id}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        }, (payload) => {
          console.log('New notification:', payload);
          // Update notification count in navbar
        })
        .subscribe();

      return () => {
        contentSubscription.unsubscribe();
        notificationSubscription.unsubscribe();
      };
    }
  }, [user]);

  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-white">
        <Navbar />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Homepage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/content/:id" element={<ContentDetailPage />} />
          <Route path="/search" element={<SearchPage />} />
          
          {/* Content Category Routes */}
          <Route path="/movies" element={<MoviesPage />} />
          <Route path="/series" element={<SeriesPage />} />
          <Route path="/documentaries" element={<DocumentariesPage />} />
          
          {/* Protected Routes */}
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/watchlist" 
            element={
              <ProtectedRoute>
                <WatchlistPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/history" 
            element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Admin Routes */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute adminOnly>
                <AdminPanel />
              </ProtectedRoute>
            } 
          />
          
          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;