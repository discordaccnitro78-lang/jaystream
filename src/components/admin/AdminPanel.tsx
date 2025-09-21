import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Film, 
  Eye, 
  TrendingUp, 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Filter,
  BarChart3,
  Settings,
  Upload,
  Save
} from 'lucide-react';
import { Button } from '../ui/Button';
import { contentAPI, analyticsAPI, userAPI } from '../../services/api';
import type { Content, Analytics } from '../../types';

interface AdminPanelProps {
  onClose?: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'content' | 'users' | 'analytics'>('dashboard');
  const [content, setContent] = useState<Content[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [editingContent, setEditingContent] = useState<Content | null>(null);
  const [showContentForm, setShowContentForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [contentData, statsData] = await Promise.all([
        contentAPI.getAllContent(),
        analyticsAPI.getDashboardStats()
      ]);

      setContent(contentData.data);
      setStats(statsData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteContent = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce contenu ?')) return;

    try {
      await contentAPI.deleteContent(id);
      setContent(content.filter(c => c.id !== id));
    } catch (error) {
      console.error('Error deleting content:', error);
    }
  };

  const handleSaveContent = async (contentData: Partial<Content>) => {
    try {
      if (editingContent) {
        const { data } = await contentAPI.updateContent(editingContent.id, contentData);
        if (data) {
          setContent(content.map(c => c.id === editingContent.id ? data : c));
        }
      } else {
        const { data } = await contentAPI.createContent(contentData as Omit<Content, 'id' | 'created_at' | 'updated_at'>);
        if (data) {
          setContent([data, ...content]);
        }
      }
      setEditingContent(null);
      setShowContentForm(false);
    } catch (error) {
      console.error('Error saving content:', error);
    }
  };

  const filteredContent = content.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterType === 'all' || item.content_type === filterType;
    return matchesSearch && matchesFilter;
  });

  const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; trend?: string }> = 
    ({ icon, title, value, trend }) => (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-400 text-sm">{title}</p>
            <p className="text-2xl font-bold text-white mt-1">{value}</p>
            {trend && (
              <p className="text-green-500 text-sm mt-1">
                <TrendingUp className="inline h-4 w-4 mr-1" />
                {trend}
              </p>
            )}
          </div>
          <div className="text-red-500">{icon}</div>
        </div>
      </div>
    );

  const ContentForm: React.FC<{ 
    content?: Content | null; 
    onSave: (data: Partial<Content>) => void; 
    onCancel: () => void; 
  }> = ({ content: editContent, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
      title: editContent?.title || '',
      description: editContent?.description || '',
      content_type: editContent?.content_type || 'movie',
      genre: editContent?.genre?.join(', ') || '',
      duration: editContent?.duration || 0,
      release_year: editContent?.release_year || new Date().getFullYear(),
      video_url: editContent?.video_url || '',
      banner_url: editContent?.banner_url || '',
      thumbnail_url: editContent?.thumbnail_url || '',
      trailer_url: editContent?.trailer_url || '',
      director: editContent?.director || '',
      actors: editContent?.actors?.join(', ') || '',
      languages: editContent?.languages?.join(', ') || 'French, English',
      subtitles: editContent?.subtitles?.join(', ') || 'French, English',
      quality: editContent?.quality || 'HD',
      is_featured: editContent?.is_featured || false,
      status: editContent?.status || 'draft',
      mature_content: editContent?.mature_content || false
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave({
        ...formData,
        genre: formData.genre.split(',').map(g => g.trim()),
        actors: formData.actors.split(',').map(a => a.trim()),
        languages: formData.languages.split(',').map(l => l.trim()),
        subtitles: formData.subtitles.split(',').map(s => s.trim())
      });
    };

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <h2 className="text-2xl font-bold text-white mb-6">
            {editContent ? 'Modifier le contenu' : 'Ajouter du contenu'}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Type de contenu
                </label>
                <select
                  value={formData.content_type}
                  onChange={(e) => setFormData({ ...formData, content_type: e.target.value as any })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="movie">Film</option>
                  <option value="series">Série</option>
                  <option value="documentary">Documentaire</option>
                  <option value="short">Court métrage</option>
                  <option value="live">Live</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent h-24"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Durée (minutes)
                </label>
                <input
                  type="number"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Année de sortie
                </label>
                <input
                  type="number"
                  value={formData.release_year}
                  onChange={(e) => setFormData({ ...formData, release_year: parseInt(e.target.value) })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Qualité
                </label>
                <select
                  value={formData.quality}
                  onChange={(e) => setFormData({ ...formData, quality: e.target.value as any })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="SD">SD</option>
                  <option value="HD">HD</option>
                  <option value="4K">4K</option>
                  <option value="8K">8K</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                URL de la vidéo
              </label>
              <input
                type="url"
                value={formData.video_url}
                onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="https://example.com/video.mp4 ou URL HLS"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  URL de la bannière
                </label>
                <input
                  type="url"
                  value={formData.banner_url}
                  onChange={(e) => setFormData({ ...formData, banner_url: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  URL de la miniature
                </label>
                <input
                  type="url"
                  value={formData.thumbnail_url}
                  onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Réalisateur
                </label>
                <input
                  type="text"
                  value={formData.director}
                  onChange={(e) => setFormData({ ...formData, director: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Genres (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.genre}
                  onChange={(e) => setFormData({ ...formData, genre: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="Action, Thriller, Sci-Fi"
                />
              </div>
            </div>

            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Acteurs (séparés par des virgules)
              </label>
              <input
                type="text"
                value={formData.actors}
                onChange={(e) => setFormData({ ...formData, actors: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="Tom Hardy, Leonardo DiCaprio"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Langues (séparées par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.languages}
                  onChange={(e) => setFormData({ ...formData, languages: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Sous-titres (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.subtitles}
                  onChange={(e) => setFormData({ ...formData, subtitles: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Statut
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="draft">Brouillon</option>
                  <option value="published">Publié</option>
                  <option value="coming_soon">Bientôt disponible</option>
                  <option value="archived">Archivé</option>
                </select>
              </div>
            </div>

            <div className="flex items-center space-x-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                />
                <span className="ml-2 text-gray-300">Contenu à la une</span>
              </label>
              
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.mature_content}
                  onChange={(e) => setFormData({ ...formData, mature_content: e.target.checked })}
                  className="w-4 h-4 text-red-600 bg-gray-700 border-gray-600 rounded focus:ring-red-500"
                />
                <span className="ml-2 text-gray-300">Contenu mature</span>
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button type="submit" className="flex-1">
                <Save className="h-4 w-4 mr-2" />
                Enregistrer
              </Button>
              <Button 
                type="button" 
                variant="secondary" 
                onClick={onCancel}
                className="flex-1"
              >
                Annuler
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-red-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-red-500">JayStream Admin</h1>
          {onClose && (
            <Button onClick={onClose} variant="secondary">
              Retour au site
            </Button>
          )}
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-gray-800 border-r border-gray-700 min-h-[calc(100vh-73px)]">
          <nav className="p-4">
            <div className="space-y-2">
              {[
                { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
                { key: 'content', label: 'Contenu', icon: Film },
                { key: 'users', label: 'Utilisateurs', icon: Users },
                { key: 'analytics', label: 'Analytics', icon: TrendingUp }
              ].map(item => (
                <button
                  key={item.key}
                  onClick={() => setActiveTab(item.key as any)}
                  className={`w-full flex items-center px-4 py-2 text-left rounded-lg transition-colors ${
                    activeTab === item.key 
                      ? 'bg-red-600 text-white' 
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 p-6">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <h2 className="text-3xl font-bold">Dashboard</h2>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard
                  icon={<Users className="h-8 w-8" />}
                  title="Utilisateurs totaux"
                  value={stats.totalUsers || 0}
                  trend="+12% ce mois"
                />
                <StatCard
                  icon={<Film className="h-8 w-8" />}
                  title="Contenus totaux"
                  value={stats.totalContent || 0}
                  trend="+5% cette semaine"
                />
                <StatCard
                  icon={<Eye className="h-8 w-8" />}
                  title="Vues totales"
                  value={stats.totalViews || 0}
                  trend="+25% aujourd'hui"
                />
              </div>

              {/* Charts placeholder */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <h3 className="text-xl font-semibold mb-4">Vues par jour</h3>
                  <div className="h-64 bg-gray-700 rounded-lg flex items-center justify-center">
                    <p className="text-gray-400">Graphique des vues</p>
                  </div>
                </div>
                
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <h3 className="text-xl font-semibold mb-4">Contenu populaire</h3>
                  <div className="space-y-3">
                    {content.slice(0, 5).map(item => (
                      <div key={item.id} className="flex items-center justify-between">
                        <span className="text-gray-300">{item.title}</span>
                        <span className="text-red-500 font-semibold">{item.view_count} vues</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'content' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold">Gestion du contenu</h2>
                <Button onClick={() => setShowContentForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter du contenu
                </Button>
              </div>

              {/* Search and Filters */}
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher du contenu..."
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="all">Tous les types</option>
                  <option value="movie">Films</option>
                  <option value="series">Séries</option>
                  <option value="documentary">Documentaires</option>
                </select>
              </div>

              {/* Content Table */}
              <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-700">
                      <tr>
                        <th className="text-left py-3 px-4">Titre</th>
                        <th className="text-left py-3 px-4">Type</th>
                        <th className="text-left py-3 px-4">Statut</th>
                        <th className="text-left py-3 px-4">Vues</th>
                        <th className="text-left py-3 px-4">Créé</th>
                        <th className="text-left py-3 px-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {filteredContent.map(item => (
                        <tr key={item.id} className="hover:bg-gray-700/50">
                          <td className="py-3 px-4">
                            <div className="flex items-center space-x-3">
                              <img 
                                src={item.thumbnail_url} 
                                alt={item.title}
                                className="w-12 h-8 object-cover rounded"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/placeholder-movie.jpg';
                                }}
                              />
                              <div>
                                <p className="font-medium">{item.title}</p>
                                <p className="text-sm text-gray-400">{item.release_year}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="bg-gray-600 px-2 py-1 rounded-full text-xs">
                              {item.content_type}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              item.status === 'published' ? 'bg-green-600' :
                              item.status === 'draft' ? 'bg-yellow-600' :
                              item.status === 'coming_soon' ? 'bg-blue-600' :
                              'bg-gray-600'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-300">
                            {item.view_count?.toLocaleString() || 0}
                          </td>
                          <td className="py-3 px-4 text-gray-400 text-sm">
                            {new Date(item.created_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => {
                                  setEditingContent(item);
                                  setShowContentForm(true);
                                }}
                                className="p-1 text-blue-400 hover:text-blue-300"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteContent(item.id)}
                                className="p-1 text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
              <h2 className="text-3xl font-bold">Gestion des utilisateurs</h2>
              <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                <p className="text-gray-400">Fonctionnalité de gestion des utilisateurs à venir...</p>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <h2 className="text-3xl font-bold">Analytics</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
                  <h3 className="text-xl font-semibold mb-4">Analytics détaillées</h3>
                  <p className="text-gray-400">Graphiques et métriques avancées à venir...</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content Form Modal */}
      {showContentForm && (
        <ContentForm
          content={editingContent}
          onSave={handleSaveContent}
          onCancel={() => {
            setShowContentForm(false);
            setEditingContent(null);
          }}
        />
      )}
    </div>
  );
};