import React, { useState } from 'react';
import { ExternalLink, Calendar, User, ThumbsUp } from 'lucide-react';
import type { Post } from '../api';

interface PostFeedProps {
  posts: Post[];
  title?: string;
}

type SortOption = 'newest' | 'score' | 'sentiment-high' | 'sentiment-low';
type FilterOption = 'all' | 'positive' | 'neutral' | 'negative';

export const PostFeed: React.FC<PostFeedProps> = ({ posts, title = 'Recent Social Feed' }) => {
  const [sortBy, setSortBy] = useState<SortOption>('score');
  const [filterBy, setFilterBy] = useState<FilterOption>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(10);

  const formatTimeAgo = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const seconds = Math.floor((new Date().getTime() - d.getTime()) / 1000);
      
      let interval = Math.floor(seconds / 31536000);
      if (interval > 1) return `${interval}y ago`;
      interval = Math.floor(seconds / 2592000);
      if (interval > 1) return `${interval}mo ago`;
      interval = Math.floor(seconds / 86400);
      if (interval > 1) return `${interval}d ago`;
      interval = Math.floor(seconds / 3600);
      if (interval > 1) return `${interval}h ago`;
      interval = Math.floor(seconds / 60);
      if (interval > 1) return `${interval}m ago`;
      return 'just now';
    } catch {
      return dateStr;
    }
  };

  const getSourceStyle = (source: string) => {
    switch (source.toLowerCase()) {
      case 'reddit':
        return { color: '#ff4500', background: 'rgba(255, 69, 0, 0.08)', border: '1px solid rgba(255, 69, 0, 0.2)' };
      case 'hackernews':
        return { color: '#ff6600', background: 'rgba(255, 102, 0, 0.08)', border: '1px solid rgba(255, 102, 0, 0.2)' };
      case 'newsapi':
        return { color: 'var(--secondary)', background: 'var(--secondary-glow)', border: '1px solid rgba(20, 184, 166, 0.2)' };
      default:
        return { color: 'var(--text-muted)', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid var(--border-glass)' };
    }
  };

  // 1. Filter posts
  const filteredPosts = posts.filter(post => {
    const matchesSentiment = filterBy === 'all' || post.sentiment_type === filterBy;
    const matchesSource = sourceFilter === 'all' || post.source.toLowerCase() === sourceFilter.toLowerCase();
    
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery = !query || 
      post.title.toLowerCase().includes(query) || 
      (post.content && post.content.toLowerCase().includes(query)) ||
      post.author.toLowerCase().includes(query);

    return matchesSentiment && matchesSource && matchesQuery;
  });

  // 2. Sort posts
  const sortedPosts = [...filteredPosts].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    }
    if (sortBy === 'score') {
      return b.score - a.score;
    }
    if (sortBy === 'sentiment-high') {
      return b.sentiment_score - a.sentiment_score;
    }
    if (sortBy === 'sentiment-low') {
      return a.sentiment_score - b.sentiment_score;
    }
    return 0;
  });

  const handleShowMore = () => {
    setVisibleCount(prev => prev + 10);
  };

  return (
    <div className="glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Header and Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, fontFamily: 'var(--font-title)' }}>
          {title} ({filteredPosts.length})
        </h3>
 
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {/* Text Search Input */}
          <input
            type="text"
            placeholder="Search feed..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(10); }}
            className="glass-input"
            style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '6px', width: '150px', height: '34px' }}
          />

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => { setSourceFilter(e.target.value); setVisibleCount(10); }}
            className="glass-input"
            style={{ padding: '6px 28px 6px 12px', fontSize: '13px', borderRadius: '6px', cursor: 'pointer', height: '34px' }}
          >
            <option value="all">All Sources</option>
            <option value="reddit">Reddit</option>
            <option value="hackernews">HackerNews</option>
            <option value="newsapi">NewsAPI</option>
          </select>

          {/* Sentiment Filter */}
          <select
            value={filterBy}
            onChange={(e) => { setFilterBy(e.target.value as FilterOption); setVisibleCount(10); }}
            className="glass-input"
            style={{ padding: '6px 28px 6px 12px', fontSize: '13px', borderRadius: '6px', cursor: 'pointer', height: '34px' }}
          >
            <option value="all">All Sentiment</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
 
          {/* Sort selection */}
          <select
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value as SortOption); setVisibleCount(10); }}
            className="glass-input"
            style={{ padding: '6px 28px 6px 12px', fontSize: '13px', borderRadius: '6px', cursor: 'pointer', height: '34px' }}
          >
            <option value="score">Highest Engagement</option>
            <option value="newest">Newest</option>
            <option value="sentiment-high">Most Positive</option>
            <option value="sentiment-low">Most Negative</option>
          </select>
        </div>
      </div>

      {/* Feed list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {sortedPosts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-dark)' }}>
            No matching posts found in feed.
          </div>
        ) : (
          sortedPosts.slice(0, visibleCount).map((post, idx) => {
            const srcStyle = getSourceStyle(post.source);
            const badgeClass = post.sentiment_type === 'positive'
              ? 'badge-positive'
              : post.sentiment_type === 'negative'
              ? 'badge-negative'
              : 'badge-neutral';
              
            return (
              <div
                key={idx}
                className="feed-item"
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-glass)',
                  background: 'rgba(255, 255, 255, 0.02)',
                  transition: 'var(--transition-smooth)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                {/* Meta details */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span className="badge" style={{ ...srcStyle, textTransform: 'none', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                      {post.source}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>
                      <User size={13} />
                      {post.author}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: 'var(--text-dark)' }}>
                      <Calendar size={13} />
                      {formatTimeAgo(post.timestamp)}
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`badge ${badgeClass}`} style={{ fontSize: '10px' }}>
                      {post.sentiment_type} ({post.sentiment_score > 0 ? `+${post.sentiment_score}` : post.sentiment_score})
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h4 style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.4 }}>
                  {post.url && post.url !== '#' ? (
                    <a
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--text-main)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      className="feed-title-link"
                    >
                      <span>{post.title}</span>
                      <ExternalLink size={13} style={{ flexShrink: 0, opacity: 0.6 }} />
                    </a>
                  ) : (
                    <span>{post.title}</span>
                  )}
                </h4>

                {/* Content text snippet */}
                {post.content && (
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5, wordBreak: 'break-word' }}>
                    {post.content.length > 220 ? `${post.content.substring(0, 220)}...` : post.content}
                  </p>
                )}

                {/* Engagement / Score footer */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.03)', paddingTop: '10px', marginTop: '4px', fontSize: '12px', color: 'var(--text-dark)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ThumbsUp size={13} />
                    <span>Score: {post.score}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Show more button */}
      {sortedPosts.length > visibleCount && (
        <button
          onClick={handleShowMore}
          className="btn-secondary"
          style={{ width: '100%', padding: '12px', fontWeight: 600, display: 'flex', justifyContent: 'center' }}
        >
          Show More Posts
        </button>
      )}

      <style>{`
        .feed-item:hover {
          border-color: rgba(255, 255, 255, 0.12) !important;
          background: rgba(255, 255, 255, 0.04) !important;
          transform: translateX(4px);
        }
        .feed-title-link:hover {
          color: var(--primary-light) !important;
          text-decoration: underline !important;
        }
      `}</style>

    </div>
  );
};
export default PostFeed;
