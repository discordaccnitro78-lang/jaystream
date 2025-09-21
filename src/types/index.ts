export interface User {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  subscription_plan: 'free' | 'premium' | 'vip';
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: 'admin' | 'moderator' | 'user';
  created_at: string;
}

export interface Content {
  id: string;
  title: string;
  description: string;
  content_type: 'movie' | 'series' | 'documentary' | 'short' | 'live';
  genre: string[];
  duration: number;
  release_year: number;
  video_url?: string;
  video_segments?: VideoSegment[];
  banner_url: string;
  thumbnail_url: string;
  trailer_url?: string;
  director: string;
  actors: string[];
  languages: string[];
  subtitles: string[];
  quality: 'SD' | 'HD' | '4K' | '8K';
  is_featured: boolean;
  status: 'published' | 'draft' | 'coming_soon' | 'archived';
  view_count: number;
  rating: number;
  mature_content: boolean;
  created_at: string;
  updated_at: string;
}

export interface VideoSegment {
  segment_number: number;
  url: string;
  duration: number;
  quality: string;
}

export interface Episode {
  id: string;
  series_id: string;
  season_number: number;
  episode_number: number;
  title: string;
  description: string;
  duration: number;
  video_url?: string;
  video_segments?: VideoSegment[];
  thumbnail_url: string;
  air_date: string;
  view_count: number;
}

export interface Season {
  id: string;
  series_id: string;
  season_number: number;
  title: string;
  description: string;
  episodes: Episode[];
  release_year: number;
  poster_url: string;
}

export interface UserWatchlist {
  id: string;
  user_id: string;
  content_id: string;
  created_at: string;
}

export interface ViewingHistory {
  id: string;
  user_id: string;
  content_id: string;
  episode_id?: string;
  progress: number;
  completed: boolean;
  last_watched: string;
}

export interface ContentRating {
  id: string;
  user_id: string;
  content_id: string;
  rating: number;
  review?: string;
  created_at: string;
  user: {
    display_name: string;
    avatar_url?: string;
  };
}

export interface Playlist {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  is_public: boolean;
  thumbnail_url?: string;
  content_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'new_content' | 'recommendation' | 'system' | 'social';
  read: boolean;
  action_url?: string;
  created_at: string;
}

export interface StreamingSession {
  id: string;
  user_id: string;
  content_id: string;
  episode_id?: string;
  device_info: string;
  ip_address: string;
  location?: string;
  started_at: string;
  ended_at?: string;
  bandwidth_used: number;
}

export interface Analytics {
  total_users: number;
  active_users_today: number;
  total_content: number;
  total_views: number;
  popular_content: Content[];
  user_demographics: any;
  viewing_patterns: any;
}