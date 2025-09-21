import React, { useState, useEffect } from 'react';
import { 
  User, 
  Settings, 
  Heart, 
  Clock, 
  Star,
  Edit2,
  Save,
  Eye,
  Calendar,
  Film,
  TrendingUp
} from 'lucide-react';
import { Button } from '../ui/Button';
import { ContentCard } from '../ContentCard/ContentCard';
import { useAuth } from '../../hooks/useAuth';
import { watchlistAPI, historyAPI, ratingsAPI, contentAPI } from '../../services/api';
import type { Content, ViewingHistory, UserWatchlist } from '../../types';

export const ProfilePage: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'watchlist' | 'history' | 'ratings' | 'settings'>('overview');
  const [watchlist, setWatchlist] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [ratings, setRatings] = useState<any[]>([]);
  const [continueWatching, setContinueWatching] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    display_name: profile?.display_name || '',
    avatar_url: profile?.avatar_url || ''
  });

  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      const [watchlistResult, historyResult, continueResult] = await Promise.all([
        watchlistAPI.getUserWatchlist(user.id),
        historyAPI.getUserHistory(user.id),
        historyAPI.getContinueWatching(user.id)
      ]);

      setWatchlist(watchlistResult.data || []);
      setHistory(historyResult.data || []);
      setContinueWatching(continueResult.data || []);
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async () => {
    try {
      await updateProfile(formData);
      setEditMode(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const removeFromWatchlist = async (contentId: string) => {
    if (!user) return;
    
    try {
      await watchlistAPI.removeFromWatchlist(user.id, contentId);
      setWatchlist(watchlist.filter(item => item.content_id !== contentId));
    } catch (error) {
      console.error('Error removing from watchlist:', error);
    }
  };

  const getWatchingStats = () => {
    const totalWatched = history.filter(h => h.completed).length;
    const totalHours = history.reduce((acc, h) => {
      return acc + (h.content?.duration || 0);
    }, 0) / 60;
    const favoriteGenres = history.reduce((acc, h) => {
      if (h.content?.genre) {
        h.content.genre.forEach((g: string) => {
          acc[g] = (acc[g] || 0) + 1;
        });
      }
      return acc;
    }, {} as Record<string, number>);
    
    const topGenre = Object.entries(favoriteGenres).sort(([,a], [,b]) => b - a)[0];

    return {
      totalWatched,
      totalHours: Math.round(totalHours),
      favoriteGenre: topGenre?.[0] || 'Aucun',
      watchlistCount: watchlist.length
    };
  };

  const stats = getWatchingStats();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-red-600 to-red-800 relative">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="container mx-auto px-6 py-12 relative">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="relative">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full border-4 border-white/20"
                />
              ) : (
                <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center border-4 border-white/20">
                  <User className="h-12 w-12 text-gray-400" />
                </div>
              )}
            </div>
            
            <div className="flex-1">
              {editMode ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    className="text-3xl font-bold bg-transparent border-b border-white/50 focus:border-white outline-none text-white placeholder-white/70"
                    placeholder="Nom d'affichage"
                  />
                  <input
                    type="url"
                    value={formData.avatar_url}
                    onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                    className="bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white placeholder-white/70 focus:ring-2 focus:ring-white/50 focus:border-transparent"
                    placeholder="URL de l'avatar"
                  />
                  <div className="flex gap-3">
                    <Button onClick={handleProfileUpdate} size="sm">
                      <Save className="h-4 w-4 mr-2" />
                      Enregistrer
                    </Button>
                    <Button 
                      onClick={() => setEditMode(false)} 
                      variant="secondary" 
                      size="sm"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      Annuler
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold">{profile?.display_name || 'Utilisateur'}</h1>
                    <Button 
                      onClick={() => setEditMode(true)}
                      size="sm"
                      variant="secondary"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-white/70 mb-4">{user?.email}</p>
                  <div className="flex gap-6 text-sm">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Membre depuis {new Date(profile?.created_at || '').toLocaleDateString()}
                    </span>
                    <span className="bg-white/10 px-2 py-1 rounded-full">
                      {profile?.subscription_plan || 'Gratuit'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-gray-700">
        <div className="container mx-auto px-6">
          <nav className="flex space-x-8">
            {[
              { key: 'overview', label: 'Aperçu', icon: TrendingUp },
              { key: 'watchlist', label: 'Ma liste', icon: Heart },
              { key: 'history', label: 'Historique', icon: Clock },
              { key: 'ratings', label: 'Mes notes', icon: Star },
              { key: 'settings', label: 'Paramètres', icon: Settings }
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 py-4 px-2 border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? 'border-red-500 text-red-500'
                    : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-6 py-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-gray-800 rounded-xl p-6 text-center">
                <Film className="h-8 w-8 text-red-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{stats.totalWatched}</div>
                <div className="text-gray-400 text-sm">Contenus regardés</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 text-center">
                <Clock className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{stats.totalHours}h</div>
                <div className="text-gray-400 text-sm">Temps de visionnage</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 text-center">
                <Heart className="h-8 w-8 text-pink-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{stats.watchlistCount}</div>
                <div className="text-gray-400 text-sm">Dans ma liste</div>
              </div>
              <div className="bg-gray-800 rounded-xl p-6 text-center">
                <Star className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                <div className="text-xl font-bold">{stats.favoriteGenre}</div>
                <div className="text-gray-400 text-sm">Genre préféré</div>
              </div>
            </div>

            {/* Continue Watching */}
            {continueWatching.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Reprendre le visionnage</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                  {continueWatching.slice(0, 4).map(item => (
                    <div key={item.id} className="relative">
                      <ContentCard content={item.content} />
                      <div className="absolute bottom-2 left-2 right-2">
                        <div className="bg-red-600 h-1 rounded-full">
                          <div 
                            className="bg-red-400 h-full rounded-full"
                            style={{ 
                              width: `${(item.progress / (item.content.duration * 60)) * 100}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div>
              <h2 className="text-2xl font-bold mb-4">Activité récente</h2>
              <div className="bg-gray-800 rounded-xl divide-y divide-gray-700">
                {history.slice(0, 5).map(item => (
                  <div key={item.id} className="p-4 flex items-center gap-4">
                    <img
                      src={item.content.thumbnail_url}
                      alt={item.content.title}
                      className="w-16 h-10 object-cover rounded"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder-movie.jpg';
                      }}
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold">{item.content.title}</h3>
                      <p className="text-gray-400 text-sm">
                        {item.completed ? 'Terminé' : `${Math.round((item.progress / (item.content.duration * 60)) * 100)}% regardé`}
                      </p>
                    </div>
                    <span className="text-gray-400 text-sm">
                      {new Date(item.last_watched).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'watchlist' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Ma liste ({watchlist.length})</h2>
            </div>
            
            {watchlist.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {watchlist.map(item => (
                  <div key={item.id} className="relative group">
                    <ContentCard content={item.content} />
                    <button
                      onClick={() => removeFromWatchlist(item.content_id)}
                      className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Heart className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Votre liste est vide</h3>
                <p className="text-gray-400">
                  Ajoutez des contenus à votre liste pour les regarder plus tard
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div>
            <h2 className="text-2xl font-bold mb-6">Historique de visionnage</h2>
            
            {history.length > 0 ? (
              <div className="bg-gray-800 rounded-xl divide-y divide-gray-700">
                {history.map(item => (
                  <div key={item.id} className="p-4 flex items-center gap-4 hover:bg-gray-700/50 transition-colors">
                    <img
                      src={item.content.thumbnail_url}
                      alt={item.content.title}
                      className="w-20 h-12 object-cover rounded flex-shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/placeholder-movie.jpg';
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-lg">{item.content.title}</h3>
                      <p className="text-gray-400 text-sm mb-1">{item.content.description}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>{item.content.release_year}</span>
                        <span>{item.content.duration}min</span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {new Date(item.last_watched).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-medium ${item.completed ? 'text-green-500' : 'text-yellow-500'}`}>
                        {item.completed ? 'Terminé' : `${Math.round((item.progress / (item.content.duration * 60)) * 100)}%`}
                      </div>
                      {!item.completed && (
                        <div className="w-20 bg-gray-700 rounded-full h-2 mt-1">
                          <div 
                            className="bg-red-600 h-2 rounded-full"
                            style={{ 
                              width: `${(item.progress / (item.content.duration * 60)) * 100}%` 
                            }}
                          ></div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Clock className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Aucun historique</h3>
                <p className="text-gray-400">
                  Votre historique de visionnage apparaîtra ici
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold mb-6">Paramètres du compte</h2>
            
            <div className="bg-gray-800 rounded-xl p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Informations personnelles</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Adresse email
                    </label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-400"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Nom d'affichage
                    </label>
                    <input
                      type="text"
                      value={formData.display_name}
                      onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    />
                  </div>
                  
                  <Button onClick={handleProfileUpdate}>
                    Sauvegarder les modifications
                  </Button>
                </div>
              </div>

              <div className="border-t border-gray-700 pt-6">
                <h3 className="text-lg font-semibold mb-4">Préférences</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Plan d'abonnement
                    </label>
                    <div className="bg-gray-700 rounded-lg px-3 py-2 text-gray-400">
                      {profile?.subscription_plan || 'Gratuit'} - Actuel
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium text-gray-300">
                        Lecture automatique
                      </label>
                      <p className="text-sm text-gray-500">
                        Démarrer automatiquement la lecture du contenu suivant
                      </p>
                    </div>
                    <input type="checkbox" className="rounded" defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-sm font-medium text-gray-300">
                        Notifications
                      </label>
                      <p className="text-sm text-gray-500">
                        Recevoir des notifications sur les nouveaux contenus
                      </p>
                    </div>
                    <input type="checkbox" className="rounded" defaultChecked />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};