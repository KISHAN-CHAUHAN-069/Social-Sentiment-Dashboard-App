import React, { useState } from 'react';
import { Search, GitCompare, RefreshCw } from 'lucide-react';

interface SearchBarProps {
  onSearch: (q1: string, q2: string | null, sources: string[]) => void;
  isLoading: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onSearch, isLoading }) => {
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [isCompare, setIsCompare] = useState(false);
  const [sources, setSources] = useState<string[]>(['hackernews', 'reddit', 'newsapi', 'github', 'stackoverflow', 'youtube', 'twitter']);

  const handleSourceToggle = (source: string) => {
    if (sources.includes(source)) {
      if (sources.length > 1) {
        setSources(sources.filter((s) => s !== source));
      }
    } else {
      setSources([...sources, source]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q1.trim()) return;
    onSearch(q1.trim(), isCompare && q2.trim() ? q2.trim() : null, sources);
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card animate-fade-in" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Input fields */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '280px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {isCompare ? 'First Keyword' : 'Search Keyword'}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="glass-input"
                placeholder="e.g. OpenAI, React, Apple..."
                value={q1}
                onChange={(e) => setQ1(e.target.value)}
                style={{ width: '100%', paddingLeft: '40px' }}
                disabled={isLoading}
              />
              <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} />
            </div>
          </div>

          {isCompare && (
            <>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--primary-light)', padding: '24px 0 0 0' }}>VS</div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '280px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Second Keyword
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="glass-input"
                    placeholder="e.g. Anthropic, Vue, Google..."
                    value={q2}
                    onChange={(e) => setQ2(e.target.value)}
                    style={{ width: '100%', paddingLeft: '40px' }}
                    disabled={isLoading}
                  />
                  <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Filters and Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
          
          {/* Source Selectors */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500 }}>Data Sources:</span>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {['hackernews', 'reddit', 'newsapi', 'github', 'stackoverflow', 'youtube', 'twitter'].map((src) => {
                const isActive = sources.includes(src);
                let label = src;
                if (src === 'hackernews') label = 'HackerNews';
                else if (src === 'newsapi') label = 'NewsAPI';
                else if (src === 'reddit') label = 'Reddit';
                else if (src === 'github') label = 'GitHub';
                else if (src === 'stackoverflow') label = 'StackOverflow';
                else if (src === 'youtube') label = 'YouTube';
                else if (src === 'twitter') label = 'Twitter/X';

                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleSourceToggle(src)}
                    className="badge"
                    style={{
                      cursor: 'pointer',
                      background: isActive ? 'var(--primary-glow)' : 'transparent',
                      color: isActive ? 'var(--text-main)' : 'var(--text-dark)',
                      border: `1px solid ${isActive ? 'var(--primary)' : 'var(--border-glass)'}`,
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      textTransform: 'none',
                      transition: 'var(--transition-smooth)',
                      marginBottom: '4px'
                    }}
                    disabled={isLoading}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={() => setIsCompare(!isCompare)}
              className="btn-secondary"
              style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '8px' }}
              disabled={isLoading}
            >
              <GitCompare size={16} />
              {isCompare ? 'Single Search' : 'Compare Mode'}
            </button>

            <button
              type="submit"
              className="btn-primary"
              style={{ minWidth: '130px', display: 'flex', alignItems: 'center', gap: '8px' }}
              disabled={isLoading || !q1.trim() || (isCompare && !q2.trim())}
            >
              {isLoading ? (
                <>
                  <RefreshCw size={16} className="spin-animation" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Search size={16} />
                  <span>Search</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin-animation {
          animation: spin 1.5s linear infinite;
        }
      `}</style>
    </form>
  );
};
export default SearchBar;
