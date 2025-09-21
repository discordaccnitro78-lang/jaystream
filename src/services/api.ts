import { createClient } from '@supabase/supabase-js';
import type { Content, User, UserRole, ViewingHistory, ContentRating, Notification } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Authentication API
export const authAPI = {
  async signUp(email: string, password: string, displayName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
        },
      },
    });
    return { data, error };
  },

  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { data, error };
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  async updateProfile(updates: Partial<User>) {
    const user = await this.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('user_id', user.id)
      .select()
      .single();
    
    return { data, error };
  }
};

// Content API
export const contentAPI = {
  async getAllContent(filters?: {
    type?: string;
    genre?: string;
    featured?: boolean;
    limit?: number;
  }) {
    let query = supabase
      .from('content')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (filters?.type) {
      query = query.eq('content_type', filters.type);
    }
    
    if (filters?.genre) {
      query = query.contains('genre', [filters.genre]);
    }
    
    if (filters?.featured !== undefined) {
      query = query.eq('is_featured', filters.featured);
    }
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    return { data: data as Content[] || [], error };
  },

  async getContentById(id: string) {
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .eq('id', id)
      .single();
    
    return { data: data as Content || null, error };
  },

  async createContent(content: Omit<Content, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('content')
      .insert(content)
      .select()
      .single();
    
    return { data: data as Content || null, error };
  },

  async updateContent(id: string, updates: Partial<Content>) {
    const { data, error } = await supabase
      .from('content')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    return { data: data as Content || null, error };
  },

  async deleteContent(id: string) {
    const { error } = await supabase
      .from('content')
      .delete()
      .eq('id', id);
    
    return { error };
  },

  async searchContent(query: string) {
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .or(`title.ilike.%${query}%,description.ilike.%${query}%,director.ilike.%${query}%`)
      .eq('status', 'published')
      .limit(20);
    
    return { data: data as Content[] || [], error };
  },

  async getRecommendations(userId?: string) {
    // Simple recommendation based on viewing history and ratings
    let query = supabase
      .from('content')
      .select('*')
      .eq('status', 'published')
      .order('rating', { ascending: false })
      .limit(10);

    if (userId) {
      // Get user's viewing history to exclude already watched content
      const { data: history } = await supabase
        .from('viewing_history')
        .select('content_id')
        .eq('user_id', userId);
      
      if (history && history.length > 0) {
        const watchedIds = history.map(h => h.content_id);
        query = query.not('id', 'in', `(${watchedIds.join(',')})`);
      }
    }

    const { data, error } = await query;
    return { data: data as Content[] || [], error };
  },

  async incrementViewCount(contentId: string) {
    const { error } = await supabase
      .rpc('increment_view_count', { content_id: contentId });
    
    return { error };
  }
};

// User API
export const userAPI = {
  async getUserProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    return { data: data as User || null, error };
  },

  async getUserRole(userId: string) {
    const { data, error } = await supabase
      .from('user_roles')
      .select('*')
      .eq('user_id', userId);
    
    return { data: data as UserRole[] || [], error };
  },

  async isAdmin(userId: string) {
    const { data } = await this.getUserRole(userId);
    return data?.some(role => role.role === 'admin') || false;
  },

  async updateUserRole(userId: string, role: 'admin' | 'moderator' | 'user') {
    const { data, error } = await supabase
      .from('user_roles')
      .upsert({ user_id: userId, role })
      .select()
      .single();
    
    return { data, error };
  }
};

// Watchlist API
export const watchlistAPI = {
  async getUserWatchlist(userId: string) {
    const { data, error } = await supabase
      .from('user_watchlist')
      .select(`
        *,
        content (*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    return { data: data || [], error };
  },

  async addToWatchlist(userId: string, contentId: string) {
    const { data, error } = await supabase
      .from('user_watchlist')
      .insert({ user_id: userId, content_id: contentId })
      .select()
      .single();
    
    return { data, error };
  },

  async removeFromWatchlist(userId: string, contentId: string) {
    const { error } = await supabase
      .from('user_watchlist')
      .delete()
      .eq('user_id', userId)
      .eq('content_id', contentId);
    
    return { error };
  },

  async isInWatchlist(userId: string, contentId: string) {
    const { data } = await supabase
      .from('user_watchlist')
      .select('id')
      .eq('user_id', userId)
      .eq('content_id', contentId)
      .single();
    
    return !!data;
  }
};

// Viewing History API
export const historyAPI = {
  async updateProgress(userId: string, contentId: string, progress: number, completed: boolean = false) {
    const { data, error } = await supabase
      .from('viewing_history')
      .upsert({
        user_id: userId,
        content_id: contentId,
        progress,
        completed,
        last_watched: new Date().toISOString()
      })
      .select()
      .single();
    
    return { data, error };
  },

  async getUserHistory(userId: string) {
    const { data, error } = await supabase
      .from('viewing_history')
      .select(`
        *,
        content (*)
      `)
      .eq('user_id', userId)
      .order('last_watched', { ascending: false });
    
    return { data: data || [], error };
  },

  async getContinueWatching(userId: string) {
    const { data, error } = await supabase
      .from('viewing_history')
      .select(`
        *,
        content (*)
      `)
      .eq('user_id', userId)
      .eq('completed', false)
      .gt('progress', 0)
      .order('last_watched', { ascending: false })
      .limit(10);
    
    return { data: data || [], error };
  }
};

// Ratings API
export const ratingsAPI = {
  async rateContent(userId: string, contentId: string, rating: number, review?: string) {
    const { data, error } = await supabase
      .from('content_ratings')
      .upsert({
        user_id: userId,
        content_id: contentId,
        rating,
        review
      })
      .select()
      .single();
    
    return { data, error };
  },

  async getContentRatings(contentId: string) {
    const { data, error } = await supabase
      .from('content_ratings')
      .select(`
        *,
        profiles!user_id (display_name, avatar_url)
      `)
      .eq('content_id', contentId)
      .order('created_at', { ascending: false });
    
    return { data: data || [], error };
  },

  async getUserRating(userId: string, contentId: string) {
    const { data, error } = await supabase
      .from('content_ratings')
      .select('*')
      .eq('user_id', userId)
      .eq('content_id', contentId)
      .single();
    
    return { data, error };
  }
};

// Analytics API
export const analyticsAPI = {
  async getDashboardStats() {
    const [usersResult, contentResult, viewsResult] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact' }),
      supabase.from('content').select('id', { count: 'exact' }),
      supabase.from('content').select('view_count')
    ]);

    const totalViews = viewsResult.data?.reduce((sum, item) => sum + (item.view_count || 0), 0) || 0;

    return {
      totalUsers: usersResult.count || 0,
      totalContent: contentResult.count || 0,
      totalViews,
    };
  },

  async getPopularContent(limit = 10) {
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .eq('status', 'published')
      .order('view_count', { ascending: false })
      .limit(limit);
    
    return { data: data as Content[] || [], error };
  },

  async getRecentActivity() {
    const { data, error } = await supabase
      .from('viewing_history')
      .select(`
        *,
        content (title),
        profiles!user_id (display_name)
      `)
      .order('last_watched', { ascending: false })
      .limit(50);
    
    return { data: data || [], error };
  }
};

// Notifications API
export const notificationsAPI = {
  async getUserNotifications(userId: string) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    return { data: data as Notification[] || [], error };
  },

  async markAsRead(notificationId: string) {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);
    
    return { error };
  },

  async createNotification(notification: Omit<Notification, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('notifications')
      .insert(notification)
      .select()
      .single();
    
    return { data, error };
  }
};