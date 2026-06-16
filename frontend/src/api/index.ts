import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface Post {
  title: string;
  content: string | null;
  author: string;
  url: string | null;
  timestamp: string;
  source: string;
  score: number;
  sentiment_score: number;
  sentiment_type: 'positive' | 'neutral' | 'negative';
}

export interface WordCloudItemData {
  text: string;
  value: number;
  sentiment: number;
}

export interface SearchResponseData {
  keyword: string;
  aggregate_score: number;
  positive_ratio: number;
  neutral_ratio: number;
  negative_ratio: number;
  post_count: number;
  source_distribution: Record<string, number>;
  word_cloud: WordCloudItemData[];
  posts: Post[];
}

export interface CompareResponseData {
  keyword_a: SearchResponseData;
  keyword_b: SearchResponseData;
}

export interface Snapshot {
  id: number;
  timestamp: string;
  score: number;
  positive_score: number;
  neutral_score: number;
  negative_score: number;
  post_count: number;
}

export interface AlertLog {
  id: number;
  keyword_id: number;
  keyword_text?: string;
  timestamp: string;
  score: number;
  threshold: number;
  message: string;
  resolved: boolean;
}

export interface WatchlistItem {
  id: number;
  keyword: string;
  created_at: string;
  alert_threshold: number | null;
  alert_email: string | null;
  snapshots: Snapshot[];
  alerts: AlertLog[];
}

export interface TrendItem {
  timestamp: string;
  score: number;
  positive: number;
  neutral: number;
  negative: number;
  post_count: number;
}

// Sentiment Endpoints
export const searchSentiment = async (q: string, sources?: string, nocache = false): Promise<SearchResponseData> => {
  const params: Record<string, any> = { q };
  if (sources) params.sources = sources;
  if (nocache) params.nocache = true;
  
  const response = await apiClient.get<SearchResponseData>('/api/sentiment/search', { params });
  return response.data;
};

export const getTrend = async (q: string): Promise<TrendItem[]> => {
  const response = await apiClient.get<TrendItem[]>('/api/sentiment/trend', { params: { q } });
  return response.data;
};

export const compareSentiment = async (q1: string, q2: string, sources?: string): Promise<CompareResponseData> => {
  const params: Record<string, any> = { q1, q2 };
  if (sources) params.sources = sources;
  const response = await apiClient.get<CompareResponseData>('/api/sentiment/compare', { params });
  return response.data;
};

// Keyword Watchlist Endpoints
export const getWatchlist = async (): Promise<WatchlistItem[]> => {
  const response = await apiClient.get<WatchlistItem[]>('/api/keywords', {
    params: { _: Date.now() }
  });
  return response.data;
};

export const addWatchlist = async (
  keyword: string,
  alert_threshold?: number | null,
  alert_email?: string | null
): Promise<WatchlistItem> => {
  const response = await apiClient.post<WatchlistItem>('/api/keywords', {
    keyword,
    alert_threshold: alert_threshold ?? null,
    alert_email: alert_email ?? null,
  });
  return response.data;
};

export const updateWatchlist = async (
  id: number,
  alert_threshold?: number | null,
  alert_email?: string | null
): Promise<WatchlistItem> => {
  const response = await apiClient.put<WatchlistItem>(`/api/keywords/${id}`, {
    alert_threshold: alert_threshold ?? null,
    alert_email: alert_email ?? null,
  });
  return response.data;
};

export const deleteWatchlist = async (id: number): Promise<void> => {
  await apiClient.delete(`/api/keywords/${id}`);
};

export const getActiveAlerts = async (): Promise<AlertLog[]> => {
  const response = await apiClient.get<AlertLog[]>('/api/keywords/alerts', {
    params: { _: Date.now() }
  });
  return response.data;
};

export const resolveAlert = async (id: number): Promise<void> => {
  await apiClient.post(`/api/keywords/alerts/${id}/resolve`);
};
