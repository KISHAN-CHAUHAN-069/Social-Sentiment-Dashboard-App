import React from 'react';

interface SentimentGaugeProps {
  score: number; // -1 to +1
  posRatio: number; // 0 to 1
  neuRatio: number; // 0 to 1
  negRatio: number; // 0 to 1
  title?: string;
}

export const SentimentGauge: React.FC<SentimentGaugeProps> = ({
  score,
  posRatio,
  neuRatio,
  negRatio,
  title,
}) => {
  // Convert -1 -> +1 score to 0 -> 100 percentage for the dial
  const scorePercent = Math.round(((score + 1) / 2) * 100);
  
  // Choose color based on sentiment
  let sentimentColor = 'var(--neu-color)';
  let sentimentLabel = 'Neutral';
  let sentimentClass = 'badge-neutral';
  
  if (score >= 0.05) {
    sentimentColor = 'var(--pos-color)';
    sentimentLabel = 'Positive';
    sentimentClass = 'badge-positive';
  } else if (score <= -0.05) {
    sentimentColor = 'var(--neg-color)';
    sentimentLabel = 'Negative';
    sentimentClass = 'badge-negative';
  }

  // Circular gauge config
  const radius = 80;
  const strokeWidth = 14;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  // Arc is a semi-circle or 3/4 circle. Let's do a 270-degree gauge.
  // Angle = 270, strokeDasharray = circumference
  // To rotate so it faces up and symmetric: transform rotate(-225deg)
  const angleRange = 270;
  const strokeDashoffset = circumference - (scorePercent / 100) * (angleRange / 360) * circumference;
  
  return (
    <div className="glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '100%' }}>
      {title && (
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '16px', alignSelf: 'flex-start', fontFamily: 'var(--font-title)' }}>
          {title} Sentiment
        </h3>
      )}
      
      {/* Gauge Container */}
      <div style={{ position: 'relative', width: '200px', height: '180px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <svg
          height={radius * 2}
          width={radius * 2}
          style={{ transform: 'rotate(135deg)', transformOrigin: 'center' }}
        >
          {/* Background circle track */}
          <circle
            stroke="rgba(255, 255, 255, 0.04)"
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (angleRange / 360) * circumference}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Active progress track */}
          <circle
            stroke={sentimentColor}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            style={{
              transition: 'stroke-dashoffset 1s ease-in-out',
              filter: `drop-shadow(0 0 6px ${sentimentColor})`
            }}
          />
        </svg>
        
        {/* Core Value Overlay */}
        <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', top: '55px' }}>
          <span style={{ fontSize: '36px', fontWeight: 800, fontFamily: 'var(--font-title)', color: sentimentColor }}>
            {score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2)}
          </span>
          <span className={`badge ${sentimentClass}`} style={{ fontSize: '11px', padding: '4px 12px', marginTop: '4px' }}>
            {sentimentLabel}
          </span>
        </div>
      </div>

      {/* Ratios Breakdown Bar */}
      <div style={{ width: '100%', marginTop: '10px' }}>
        <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', background: 'rgba(255, 255, 255, 0.05)', marginBottom: '16px' }}>
          <div style={{ width: `${posRatio * 100}%`, background: 'var(--pos-color)', transition: 'width 1s ease' }} title={`Positive: ${Math.round(posRatio*100)}%`} />
          <div style={{ width: `${neuRatio * 100}%`, background: 'var(--neu-color)', transition: 'width 1s ease' }} title={`Neutral: ${Math.round(neuRatio*100)}%`} />
          <div style={{ width: `${negRatio * 100}%`, background: 'var(--neg-color)', transition: 'width 1s ease' }} title={`Negative: ${Math.round(negRatio*100)}%`} />
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center', flex: 1 }}>
            <span style={{ color: 'var(--pos-color)', fontWeight: 600 }}>{Math.round(posRatio * 100)}%</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Positive</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center', flex: 1, borderLeft: '1px solid var(--border-glass)', borderRight: '1px solid var(--border-glass)' }}>
            <span style={{ color: 'var(--neu-color)', fontWeight: 600 }}>{Math.round(neuRatio * 100)}%</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Neutral</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'center', flex: 1 }}>
            <span style={{ color: 'var(--neg-color)', fontWeight: 600 }}>{Math.round(negRatio * 100)}%</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>Negative</span>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SentimentGauge;
