import React, { useState } from 'react';
import { Search, Info, Pin } from 'lucide-react';
import {
  searchSentiment,
  getTrend,
  compareSentiment,
  addWatchlist
} from '../api';
import type {
  SearchResponseData,
  CompareResponseData,
  TrendItem
} from '../api';
import SearchBar from '../components/SearchBar';
import SentimentGauge from '../components/SentimentGauge';
import TrendChart from '../components/TrendChart';
import WordCloud from '../components/WordCloud';
import PostFeed from '../components/PostFeed';
import KPICards from '../components/KPICards';

export const Dashboard: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResponseData | null>(null);
  const [compareResult, setCompareResult] = useState<CompareResponseData | null>(null);
  const [trendData, setTrendData] = useState<TrendItem[]>([]);
  const [compareTrendData, setCompareTrendData] = useState<TrendItem[]>([]);
  const [activeKeyword, setActiveKeyword] = useState('');
  const [compareKeyword, setCompareKeyword] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [watchlistSuccess, setWatchlistSuccess] = useState<string | null>(null);

  const executeSearch = async (q1: string, q2: string | null, sources: string[]) => {
    setIsLoading(true);
    setErrorMsg(null);
    setWatchlistSuccess(null);
    setSearchResult(null);
    setCompareResult(null);
    setCompareKeyword(q2);
    setActiveKeyword(q1);

    const sourcesStr = sources.join(',');

    try {
      if (q2) {
        // Compare Mode
        const [cmpRes, trnA, trnB] = await Promise.all([
          compareSentiment(q1, q2, sourcesStr),
          getTrend(q1),
          getTrend(q2)
        ]);
        setCompareResult(cmpRes);
        setTrendData(trnA);
        setCompareTrendData(trnB);
      } else {
        // Single Search Mode
        const [res, trn] = await Promise.all([
          searchSentiment(q1, sourcesStr),
          getTrend(q1)
        ]);
        setSearchResult(res);
        setTrendData(trn);
      }
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e.response?.data?.detail || 'An error occurred while fetching sentiment analytics. Please check your backend connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePinToWatchlist = async (kw: string) => {
    try {
      await addWatchlist(kw);
      setWatchlistSuccess(`"${kw}" successfully added to your watchlist!`);
      setTimeout(() => setWatchlistSuccess(null), 4000);
    } catch (e: any) {
      const err = e.response?.data?.detail || 'Failed to add keyword to watchlist. It might already be pinned.';
      alert(err);
    }
  };

  const suggestions = ['OpenAI', 'Next.js', 'Cyberpunk', 'React v19', 'Apple Vision Pro'];

  return (
    <div className="animate-fade-in" style={{ padding: '24px 0', maxWidth: '1280px', margin: '0 auto', width: '92%' }}>
      {/* Search controller */}
      <SearchBar onSearch={executeSearch} isLoading={isLoading} />

      {/* Error alert banner */}
      {errorMsg && (
        <div className="glass-card" style={{ borderColor: 'var(--neg-border)', background: 'var(--neg-bg)', color: 'var(--neg-color)', padding: '16px', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '24px' }}>
          <Info size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Watchlist Success Banner */}
      {watchlistSuccess && (
        <div className="glass-card" style={{ borderColor: 'var(--pos-border)', background: 'var(--pos-bg)', color: 'var(--pos-color)', padding: '16px', borderRadius: '12px', display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '24px' }}>
          <Info size={18} />
          <span>{watchlistSuccess}</span>
        </div>
      )}

      {/* Loading Placeholder */}
      {isLoading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '350px', gap: '16px' }}>
          <div className="loading-spinner" />
          <p style={{ color: 'var(--text-muted)', fontSize: '15px', fontWeight: 500 }}>Scanning social networks and evaluating VADER sentiment index...</p>
        </div>
      )}

      {/* Empty State suggestions */}
      {!isLoading && !searchResult && !compareResult && (
        <div className="glass-card" style={{ textAlign: 'center', padding: '60px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
          <div style={{ background: 'var(--primary-glow)', border: '1px solid rgba(139, 92, 246, 0.3)', padding: '20px', borderRadius: '50%', color: 'var(--primary-light)', display: 'inline-flex' }}>
            <Search size={36} />
          </div>
          <div>
            <h2 style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-title)', marginBottom: '8px' }}>Start Sentiment Analysis</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', maxWidth: '500px', margin: '0 auto', lineHeight: 1.5 }}>
              Type any keyword, product, or phrase above to query real-time discussions across HackerNews, Reddit, and NewsAPI.
            </p>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-dark)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Popular terms:</span>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => executeSearch(s, null, ['hackernews', 'reddit', 'newsapi'])}
                  className="btn-secondary"
                  style={{ padding: '8px 16px', borderRadius: '30px', fontSize: '13px' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Single Search Results View */}
      {!isLoading && searchResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Header Action Banner */}
          <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase', fontWeight: 600 }}>Results for</span>
              <h2 style={{ fontSize: '26px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize' }}>"{searchResult.keyword}"</h2>
            </div>
            <button
              onClick={() => handlePinToWatchlist(searchResult.keyword)}
              className="btn-secondary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary-light)', borderColor: 'var(--border-focus)' }}
            >
              <Pin size={15} />
              <span>Pin to Watchlist</span>
            </button>
          </div>

          {/* KPI Analytics Stats Row */}
          <KPICards searchResult={searchResult} trendData={trendData} />

          {/* Core Analytics Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }} className="grid-cols-2">
            <SentimentGauge
              score={searchResult.aggregate_score}
              posRatio={searchResult.positive_ratio}
              neuRatio={searchResult.neutral_ratio}
              negRatio={searchResult.negative_ratio}
            />
            <WordCloud words={searchResult.word_cloud} />
          </div>

          {/* Trend Chart */}
          <TrendChart data={trendData} keyword={activeKeyword} />

          {/* Post Feed */}
          <PostFeed posts={searchResult.posts} />

        </div>
      )}

      {/* Comparative Results View */}
      {!isLoading && compareResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Header Action Banner */}
          <div className="glass-card" style={{ padding: '16px 24px' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase', fontWeight: 600 }}>Comparative analysis</span>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', marginTop: '4px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize' }}>
                <span style={{ color: 'var(--primary)' }}>"{compareResult.keyword_a.keyword}"</span>
                <span style={{ color: 'var(--text-dark)', margin: '0 8px' }}>vs</span>
                <span style={{ color: 'var(--secondary)' }}>"{compareResult.keyword_b.keyword}"</span>
              </h2>
            </div>
          </div>

          {/* Comparative KPI Stats Row */}
          <KPICards compareResult={compareResult} />

          {/* Gauges Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }} className="grid-cols-2">
            <SentimentGauge
              title={compareResult.keyword_a.keyword}
              score={compareResult.keyword_a.aggregate_score}
              posRatio={compareResult.keyword_a.positive_ratio}
              neuRatio={compareResult.keyword_a.neutral_ratio}
              negRatio={compareResult.keyword_a.negative_ratio}
            />
            <SentimentGauge
              title={compareResult.keyword_b.keyword}
              score={compareResult.keyword_b.aggregate_score}
              posRatio={compareResult.keyword_b.positive_ratio}
              neuRatio={compareResult.keyword_b.neutral_ratio}
              negRatio={compareResult.keyword_b.negative_ratio}
            />
          </div>

          {/* Comparative Trend Chart */}
          <TrendChart
            data={trendData}
            compareData={compareTrendData}
            keyword={activeKeyword}
            compareKeyword={compareKeyword || 'Secondary'}
          />

          {/* Side-by-Side WordClouds */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }} className="grid-cols-2">
            <WordCloud words={compareResult.keyword_a.word_cloud} title={`Word Cloud: ${compareResult.keyword_a.keyword}`} />
            <WordCloud words={compareResult.keyword_b.word_cloud} title={`Word Cloud: ${compareResult.keyword_b.keyword}`} />
          </div>

          {/* Side-by-Side Feeds */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }} className="grid-cols-2">
            <PostFeed posts={compareResult.keyword_a.posts} title={`Feed: ${compareResult.keyword_a.keyword}`} />
            <PostFeed posts={compareResult.keyword_b.posts} title={`Feed: ${compareResult.keyword_b.keyword}`} />
          </div>

        </div>
      )}

      <style>{`
        .loading-spinner {
          width: 50px;
          height: 50px;
          border: 4px solid rgba(255,255,255,0.03);
          border-top: 4px solid var(--primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
export default Dashboard;
