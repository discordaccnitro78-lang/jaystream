import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, Grid, List } from 'lucide-react';
import { ContentCard } from '../ContentCard/ContentCard';
import { contentAPI } from '../../services/api';
import type { Content } from '../../types';

export const SearchPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<Content[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filters, setFilters] = useState({
    type: 'all',
    genre: 'all',
    year: 'all',
    rating: 'all'
  });

  useEffect(() => {
    const searchQuery = searchParams.get('q');
    if (searchQuery && searchQuery !== query) {
      setQuery(searchQuery);
      performSearch(searchQuery);
    }
  }, [searchParams]);

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const { data } = await contentAPI.searchContent(searchQuery);
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchParams({ q: query });
      performSearch(query);
    }
  };

  const filteredResults = results.filter(content => {
    if (filters.type !== 'all' && content.content_type !== filters.type) return false;
    if (filters.genre !== 'all' && !content.genre.includes(filters.genre)) return false;
    if (filters.year !== 'all') {
      const yearRange = filters.year;
      if (yearRange === '2020s' && content.release_year < 2020) return false;
      if (yearRange === '2010s' && (content.release_year < 2010 || content.release_year >= 2020)) return false;
      if (yearRange === '2000s' && (content.release_year < 2000 || content.release_year >= 2010)) return false;
    }
    if (filters.rating !== 'all') {
      const minRating = parseFloat(filters.rating);
      if (content.rating < minRating) return false;
    }
    return true;
  });

  const genres = [...new Set(results.flatMap(c => c.genre))];
  const years = [...new Set(results.map(c => c.release_year))].sort((a, b) => b - a);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700">
        <div className="container mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold mb-6">Rechercher</h1>
          
          {/* Search Form */}
          <form onSubmit={handleSearch} className="max-w-2xl">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher des films, séries, documentaires..."
                className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white text-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Rechercher
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Results Header */}
        {query && (
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold">
                Résultats pour "{query}"
              </h2>
              <p className="text-gray-400 mt-1">
                {filteredResults.length} résultat(s) trouvé(s)
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              {/* View Mode Toggle */}
              <div className="flex bg-gray-800 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded ${viewMode === 'grid' ? 'bg-red-600' : 'hover:bg-gray-700'}`}
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded ${viewMode === 'list' ? 'bg-red-600' : 'hover:bg-gray-700'}`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          {results.length > 0 && (
            <div className="lg:col-span-1">
              <div className="bg-gray-800 rounded-xl p-6 sticky top-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filtres
                </h3>
                
                <div className="space-y-6">
                  {/* Type Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Type de contenu
                    </label>
                    <select
                      value={filters.type}
                      onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    >
                      <option value="all">Tous</option>
                      <option value="movie">Films</option>
                      <option value="series">Séries</option>
                      <option value="documentary">Documentaires</option>
                      <option value="short">Courts métrages</option>
                    </select>
                  </div>

                  {/* Genre Filter */}
                  {genres.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Genre
                      </label>
                      <select
                        value={filters.genre}
                        onChange={(e) => setFilters({ ...filters, genre: e.target.value })}
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      >
                        <option value="all">Tous les genres</option>
                        {genres.map(genre => (
                          <option key={genre} value={genre}>{genre}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Year Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Période
                    </label>
                    <select
                      value={filters.year}
                      onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    >
                      <option value="all">Toutes les années</option>
                      <option value="2020s">2020s</option>
                      <option value="2010s">2010s</option>
                      <option value="2000s">2000s</option>
                    </select>
                  </div>

                  {/* Rating Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Note minimale
                    </label>
                    <select
                      value={filters.rating}
                      onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    >
                      <option value="all">Toutes les notes</option>
                      <option value="8">8+ (Excellent)</option>
                      <option value="7">7+ (Très bon)</option>
                      <option value="6">6+ (Bon)</option>
                      <option value="5">5+ (Correct)</option>
                    </select>
                  </div>

                  {/* Clear Filters */}
                  <button
                    onClick={() => setFilters({ type: 'all', genre: 'all', year: 'all', rating: 'all' })}
                    className="w-full bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    Effacer les filtres
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          <div className={`${results.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-red-500"></div>
              </div>
            ) : query && filteredResults.length === 0 && !loading ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-bold mb-2">Aucun résultat trouvé</h3>
                <p className="text-gray-400 mb-4">
                  Essayez avec des mots-clés différents ou vérifiez l'orthographe
                </p>
                <button
                  onClick={() => {
                    setQuery('');
                    setSearchParams({});
                    setResults([]);
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg transition-colors"
                >
                  Nouvelle recherche
                </button>
              </div>
            ) : filteredResults.length > 0 ? (
              <div className={
                viewMode === 'grid' 
                  ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6'
                  : 'space-y-4'
              }>
                {filteredResults.map(content => (
                  <div key={content.id}>
                    {viewMode === 'grid' ? (
                      <ContentCard content={content} />
                    ) : (
                      <div className="bg-gray-800 rounded-xl p-4 flex gap-4 hover:bg-gray-700 transition-colors">
                        <img
                          src={content.thumbnail_url}
                          alt={content.title}
                          className="w-24 h-16 object-cover rounded flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-movie.jpg';
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-lg mb-1 truncate">{content.title}</h3>
                          <p className="text-gray-400 text-sm mb-2 line-clamp-2">
                            {content.description}
                          </p>
                          <div className="flex items-center gap-3 text-sm text-gray-500">
                            <span className="bg-gray-700 px-2 py-1 rounded">
                              {content.content_type}
                            </span>
                            <span>{content.release_year}</span>
                            <span className="flex items-center gap-1">
                              ★ {content.rating}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : !query ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">🎬</div>
                <h3 className="text-xl font-bold mb-2">Découvrez notre catalogue</h3>
                <p className="text-gray-400">
                  Recherchez parmi nos films, séries et documentaires
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};