import React from 'react';
import { MessageSquare, Globe, Zap, Award, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import type { SearchResponseData, TrendItem } from '../api';

interface KPICardsProps {
  searchResult?: SearchResponseData | null;
  trendData?: TrendItem[];
  compareResult?: {
    keyword_a: SearchResponseData;
    keyword_b: SearchResponseData;
  } | null;
}

export const KPICards: React.FC<KPICardsProps> = ({
  searchResult,
  trendData = [],
  compareResult,
}) => {
  if (compareResult) {
    const { keyword_a, keyword_b } = compareResult;

    // Calculate Comparative metrics
    const scoreDiff = keyword_a.aggregate_score - keyword_b.aggregate_score;
    const sentimentWinner = scoreDiff > 0.02 ? keyword_a.keyword : scoreDiff < -0.02 ? keyword_b.keyword : 'Tie';
    const sentimentLead = Math.abs(scoreDiff).toFixed(2);

    const volumeDiff = keyword_a.post_count - keyword_b.post_count;
    const volumeWinner = volumeDiff > 0 ? keyword_a.keyword : volumeDiff < 0 ? keyword_b.keyword : 'Tie';
    const volumeLead = Math.abs(volumeDiff);

    // Negative backlash winner (highest negative ratio)
    const backlashWinner = keyword_a.negative_ratio > keyword_b.negative_ratio ? keyword_a : keyword_b;

    // Finding shared keyword if any
    const wordsA = new Set(keyword_a.word_cloud.map(w => w.text.toLowerCase()));
    const sharedWords = keyword_b.word_cloud
      .filter(w => wordsA.has(w.text.toLowerCase()))
      .sort((a, b) => b.value - a.value);
    const topSharedWord = sharedWords.length > 0 ? sharedWords[0].text : 'None';

    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        
        {/* KPI 1: Sentiment Leader */}
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            background: 'var(--primary-glow)',
            border: '1px solid var(--border-glass)',
            padding: '10px',
            borderRadius: '12px',
            color: 'var(--primary-light)'
          }}>
            <Award size={22} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Sentiment Leader</span>
            <h4 style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize', marginTop: '2px' }}>
              {sentimentWinner === 'Tie' ? 'Draw / Comparable' : sentimentWinner}
            </h4>
            {sentimentWinner !== 'Tie' && (
              <span style={{ fontSize: '12px', color: 'var(--pos-color)', fontWeight: 500 }}>
                Leads by +{sentimentLead} score
              </span>
            )}
          </div>
        </div>

        {/* KPI 2: Volume Leader */}
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            background: 'var(--secondary-glow)',
            border: '1px solid var(--border-glass)',
            padding: '10px',
            borderRadius: '12px',
            color: 'var(--secondary)'
          }}>
            <MessageSquare size={22} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Discussion Volume</span>
            <h4 style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize', marginTop: '2px' }}>
              {volumeWinner === 'Tie' ? 'Equal Volume' : volumeWinner}
            </h4>
            {volumeWinner !== 'Tie' && (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                +{volumeLead} more discussions
              </span>
            )}
          </div>
        </div>

        {/* KPI 3: Higher Backlash */}
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.15)',
            padding: '10px',
            borderRadius: '12px',
            color: 'var(--neg-color)'
          }}>
            <TrendingDown size={22} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Higher Negative Backlash</span>
            <h4 style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize', marginTop: '2px' }}>
              {backlashWinner.keyword}
            </h4>
            <span style={{ fontSize: '12px', color: 'var(--neg-color)', fontWeight: 500 }}>
              {Math.round(backlashWinner.negative_ratio * 100)}% negative posts
            </span>
          </div>
        </div>

        {/* KPI 4: Shared Topic */}
        <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-glass)',
            padding: '10px',
            borderRadius: '12px',
            color: 'var(--text-muted)'
          }}>
            <Globe size={22} />
          </div>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Top Shared Topic</span>
            <h4 style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize', marginTop: '2px' }}>
              {topSharedWord}
            </h4>
            <span style={{ fontSize: '12px', color: 'var(--text-dark)', fontWeight: 500 }}>
              Appears in both datasets
            </span>
          </div>
        </div>

      </div>
    );
  }

  if (!searchResult) return null;

  // Single Search Calculations
  // 1. Momentum
  let momentumText = 'Stable';
  let momentumColor = 'var(--neu-color)';
  let momentumIcon = <ArrowRight size={14} />;
  
  if (trendData.length > 1) {
    const lastScore = trendData[trendData.length - 1].score;
    const avgScore = searchResult.aggregate_score;
    const diff = lastScore - avgScore;

    if (diff > 0.02) {
      momentumText = `Improving (+${Math.abs(diff).toFixed(2)})`;
      momentumColor = 'var(--pos-color)';
      momentumIcon = <TrendingUp size={14} />;
    } else if (diff < -0.02) {
      momentumText = `Declining (-${Math.abs(diff).toFixed(2)})`;
      momentumColor = 'var(--neg-color)';
      momentumIcon = <TrendingDown size={14} />;
    }
  }

  // 2. Dominant Platform
  let dominantSource = 'N/A';
  let dominantPct = 0;
  if (searchResult.source_distribution) {
    let maxVal = -1;
    let totalVal = 0;
    Object.entries(searchResult.source_distribution).forEach(([src, count]) => {
      totalVal += count;
      if (count > maxVal) {
        maxVal = count;
        dominantSource = src === 'hackernews' ? 'HackerNews' : src === 'reddit' ? 'Reddit' : src === 'newsapi' ? 'NewsAPI' : src;
      }
    });
    if (totalVal > 0) {
      dominantPct = Math.round((maxVal / totalVal) * 100);
    }
  }

  // 3. Key Positive/Negative Driver words
  let topPositiveDriver = 'None';
  let topNegativeDriver = 'None';

  const filterCloud = searchResult.word_cloud || [];
  const posDrivers = [...filterCloud]
    .filter(w => w.sentiment > 0.15 && w.text.length > 3)
    .sort((a, b) => b.value - a.value);
  const negDrivers = [...filterCloud]
    .filter(w => w.sentiment < -0.15 && w.text.length > 3)
    .sort((a, b) => b.value - a.value);

  if (posDrivers.length > 0) topPositiveDriver = posDrivers[0].text;
  if (negDrivers.length > 0) topNegativeDriver = negDrivers[0].text;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '24px' }}>
      
      {/* Card 1: Sample Volume */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          background: 'var(--primary-glow)',
          border: '1px solid var(--border-glass)',
          padding: '10px',
          borderRadius: '12px',
          color: 'var(--primary-light)'
        }}>
          <MessageSquare size={22} />
        </div>
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Total Discussions</span>
          <h4 style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-title)', marginTop: '2px' }}>
            {searchResult.post_count} posts
          </h4>
          <span style={{ fontSize: '12px', color: 'var(--text-dark)' }}>Scanned in real-time</span>
        </div>
      </div>

      {/* Card 2: Sentiment Momentum */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          background: 'var(--secondary-glow)',
          border: '1px solid var(--border-glass)',
          padding: '10px',
          borderRadius: '12px',
          color: 'var(--secondary)'
        }}>
          <Zap size={22} />
        </div>
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Sentiment Momentum</span>
          <h4 style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-title)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', color: momentumColor }}>
            {momentumText.split(' ')[0]}
          </h4>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            {momentumIcon}
            <span>vs average score</span>
          </span>
        </div>
      </div>

      {/* Card 3: Dominant Source */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-glass)',
          padding: '10px',
          borderRadius: '12px',
          color: 'var(--text-muted)'
        }}>
          <Globe size={22} />
        </div>
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Dominant Platform</span>
          <h4 style={{ fontSize: '20px', fontWeight: 800, fontFamily: 'var(--font-title)', marginTop: '2px' }}>
            {dominantSource}
          </h4>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Accounts for <strong>{dominantPct}%</strong> of posts
          </span>
        </div>
      </div>

      {/* Card 4: Top Sentiment Drivers */}
      <div className="glass-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          background: 'rgba(16, 185, 129, 0.1)',
          border: '1px solid rgba(16, 185, 129, 0.15)',
          padding: '10px',
          borderRadius: '12px',
          color: 'var(--pos-color)'
        }}>
          <Award size={22} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px' }}>Top Driver Words</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dark)' }}>Pos:</span>
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--pos-color)', textTransform: 'capitalize' }}>{topPositiveDriver}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-dark)' }}>Neg:</span>
            <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--neg-color)', textTransform: 'capitalize' }}>{topNegativeDriver}</span>
          </div>
        </div>
      </div>

    </div>
  );
};
export default KPICards;
