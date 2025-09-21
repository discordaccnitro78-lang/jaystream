import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Play, 
  Plus, 
  Check, 
  Star, 
  Calendar, 
  Clock, 
  Users,
  Share2,
  Download,
  Heart,
  MessageCircle
} from 'lucide-react';
import { Button } from '../ui/Button';
import { VideoPlayer } from '../VideoPlayer/VideoPlayer';
import { useAuth } from '../../hooks/useAuth';
import { contentAPI, watchlistAPI, ratingsAPI, historyAPI } from '../../services/api';
import type { Content, ContentRating } from '../../types';

export const ContentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [content, setContent] = useState<Content | null>(null);
  const [ratings, setRatings] = useState<ContentRating[]>([]);
  const [userRating, setUserRating] = useState<number>(0);
  const [userReview, setUserReview] = useState<string>('');
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    if (id) {
      loadContentDetails(id);
    }
  }, [id]);

  const loadContentDetails = async (contentId: string) => {
    try {
      const [contentResult, ratingsResult] = await Promise.all([
        contentAPI.getContentById(contentId),
        ratingsAPI.getContentRatings(contentId)
      ]);

      if (contentResult.data) {
        setContent(contentResult.data);
        // Increment view count
        contentAPI.incrementViewCount(contentId);
      }

      if (ratingsResult.data) {
        setRatings(ratingsResult.data as any);
      }

      if (user) {
        // Check if in watchlist
        const inWatchlist = await watchlistAPI.isInWatchlist(user.id, contentId);
        setIsInWatchlist(inWatchlist);

        // Get user's rating
        const { data: userRatingData } = await ratingsAPI.getUserRating(user.id, contentId);
        if (userRatingData) {
          setUserRating(userRatingData.rating);
          setUserReview(userRatingData.review || '');
        }
      }
    } catch (error) {
      console.error('Error loading content details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWatchlistToggle = async () => {
    if (!user || !content) return;

    try {
      if (isInWatchlist) {
        await watchlistAPI.removeFromWatchlist(user.id, content.id);
        setIsInWatchlist(false);
      } else {
        await watchlistAPI.addToWatchlist(user.id, content.id);
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error('Error updating watchlist:', error);
    }
  };

  const handleRating = async (rating: number) => {
    if (!user || !content) return;

    try {
      await ratingsAPI.rateContent(user.id, content.id, rating, userReview);
      setUserRating(rating);
      
      // Refresh ratings
      const { data } = await ratingsAPI.getContentRatings(content.id);
      if (data) {
        setRatings(data as any);
      }
    } catch (error) {
      console.error('Error rating content:', error);
    }
  };

  const handlePlay = async () => {
    if (!content || !user) return;

    // Update viewing history
    await historyAPI.updateProgress(user.id, content.id, 0);
    setShowPlayer(true);
  };

  const handleVideoProgress = async (progress: number) => {
    if (!content || !user) return;
    
    // Save progress every 10 seconds
    if (progress > 0 && progress % 10 < 1) {
      await historyAPI.updateProgress(user.id, content.id, progress * content.duration * 60 / 100);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-red-500"></div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Contenu introuvable</h1>
          <Button onClick={() => navigate('/')}>
            Retour à l'accueil
          </Button>
        </div>
      </div>
    );
  }

  if (showPlayer && content.video_url) {
    // Parse segments from URL if it's HLS
    const isHLS = content.video_url.includes('seg-') && content.video_url.includes('.ts');
    const segments = isHLS ? {
      baseUrl: content.video_url,
      totalSegments: 100 // This should be configurable per content
    } : undefined;

    return (
      <div className="min-h-screen bg-black">
        <VideoPlayer
          src={content.video_url}
          title={content.title}
          poster={content.banner_url}
          segments={segments}
          onProgress={handleVideoProgress}
          autoplay={true}
        />
        <div className="absolute top-4 left-4 z-50">
          <Button 
            onClick={() => setShowPlayer(false)}
            variant="secondary"
            className="bg-black/50 hover:bg-black/70"
          >
            ← Retour
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Hero Section */}
      <div 
        className="relative h-[70vh] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `linear-gradient(to top, rgba(17, 24, 39, 0.9), rgba(17, 24, 39, 0.3)), url(${content.banner_url})` }}
      >
        <div className="absolute inset-0 flex items-end">
          <div className="container mx-auto px-6 pb-16">
            <div className="max-w-2xl">
              <h1 className="text-5xl font-bold mb-4">{content.title}</h1>
              
              <div className="flex items-center gap-4 mb-4 text-gray-300">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                  {content.rating}/10
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {content.release_year}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {Math.floor(content.duration / 60)}h {content.duration % 60}m
                </span>
                <span className="bg-red-600 px-2 py-1 rounded text-sm">
                  {content.quality}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {content.genre.map(g => (
                  <span key={g} className="bg-gray-700 px-3 py-1 rounded-full text-sm">
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-lg text-gray-300 mb-8 line-clamp-3">
                {content.description}
              </p>

              <div className="flex gap-4">
                <Button 
                  onClick={handlePlay}
                  size="lg"
                  className="text-lg px-8 py-4"
                >
                  <Play className="h-5 w-5 mr-2 fill-current" />
                  Regarder
                </Button>
                
                <Button 
                  onClick={handleWatchlistToggle}
                  variant="secondary"
                  size="lg"
                  className="px-8 py-4"
                >
                  {isInWatchlist ? (
                    <>
                      <Check className="h-5 w-5 mr-2" />
                      Dans ma liste
                    </>
                  ) : (
                    <>
                      <Plus className="h-5 w-5 mr-2" />
                      Ma liste
                    </>
                  )}
                </Button>

                <Button 
                  variant="secondary" 
                  size="lg"
                  className="px-4"
                >
                  <Share2 className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Details */}
            <div>
              <h2 className="text-2xl font-bold mb-4">Détails</h2>
              <div className="bg-gray-800 rounded-xl p-6 space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-300 mb-2">Synopsis</h3>
                  <p className="text-gray-400">{content.description}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold text-gray-300 mb-2">Réalisateur</h3>
                    <p className="text-gray-400">{content.director}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-gray-300 mb-2">Acteurs</h3>
                    <p className="text-gray-400">{content.actors.join(', ')}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-gray-300 mb-2">Langues</h3>
                    <p className="text-gray-400">{content.languages.join(', ')}</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-gray-300 mb-2">Sous-titres</h3>
                    <p className="text-gray-400">{content.subtitles.join(', ')}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* User Rating */}
            {user && (
              <div>
                <h2 className="text-2xl font-bold mb-4">Votre évaluation</h2>
                <div className="bg-gray-800 rounded-xl p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <span className="text-gray-300">Note :</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          onClick={() => handleRating(star)}
                          className={`text-2xl ${
                            star <= userRating ? 'text-yellow-500' : 'text-gray-600'
                          } hover:text-yellow-400 transition-colors`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {showReviewForm ? (
                    <div>
                      <textarea
                        value={userReview}
                        onChange={(e) => setUserReview(e.target.value)}
                        placeholder="Écrivez votre avis..."
                        className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-red-500 focus:border-transparent h-24"
                      />
                      <div className="flex gap-2 mt-3">
                        <Button 
                          onClick={() => {
                            handleRating(userRating);
                            setShowReviewForm(false);
                          }}
                          size="sm"
                        >
                          Enregistrer
                        </Button>
                        <Button 
                          onClick={() => setShowReviewForm(false)}
                          variant="secondary"
                          size="sm"
                        >
                          Annuler
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {userReview && (
                        <p className="text-gray-300 mb-3">{userReview}</p>
                      )}
                      <Button 
                        onClick={() => setShowReviewForm(true)}
                        variant="secondary"
                        size="sm"
                      >
                        <MessageCircle className="h-4 w-4 mr-2" />
                        {userReview ? 'Modifier l\'avis' : 'Écrire un avis'}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Reviews */}
            <div>
              <h2 className="text-2xl font-bold mb-4">
                Avis ({ratings.length})
              </h2>
              <div className="space-y-4">
                {ratings.slice(0, 5).map(rating => (
                  <div key={rating.id} className="bg-gray-800 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                          <span className="font-bold">
                            {rating.user.display_name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-semibold">{rating.user.display_name}</p>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map(star => (
                              <span
                                key={star}
                                className={`text-sm ${
                                  star <= rating.rating ? 'text-yellow-500' : 'text-gray-600'
                                }`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <span className="text-gray-400 text-sm">
                        {new Date(rating.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {rating.review && (
                      <p className="text-gray-300">{rating.review}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <div className="bg-gray-800 rounded-xl p-6">
              <h3 className="text-xl font-bold mb-4">Statistiques</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Vues</span>
                  <span className="text-white font-semibold">{content.view_count?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Note moyenne</span>
                  <span className="text-yellow-500 font-semibold">{content.rating}/10</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Avis</span>
                  <span className="text-white font-semibold">{ratings.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 rounded-xl p-6">
              <h3 className="text-xl font-bold mb-4">Partager</h3>
              <div className="flex gap-3">
                <Button variant="secondary" size="sm" className="flex-1">
                  Facebook
                </Button>
                <Button variant="secondary" size="sm" className="flex-1">
                  Twitter
                </Button>
                <Button variant="secondary" size="sm" className="flex-1">
                  Copier
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};