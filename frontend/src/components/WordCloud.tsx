import React from 'react';

interface WordCloudItem {
  text: string;
  value: number;
  sentiment: number;
}

interface WordCloudProps {
  words: WordCloudItem[];
  title?: string;
}

export const WordCloud: React.FC<WordCloudProps> = ({ words, title = 'Word Association' }) => {
  if (!words || words.length === 0) {
    return (
      <div className="glass-card animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-dark)' }}>
        No word associations available. Try searching for a different keyword.
      </div>
    );
  }

  // Find range of values for font sizing
  const values = words.map(w => w.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const valRange = maxVal - minVal || 1;

  // Sizing limits (rem)
  const minSize = 0.85;
  const maxSize = 2.4;

  const getFontSize = (val: number) => {
    const scale = (val - minVal) / valRange;
    return `${(minSize + scale * (maxSize - minSize)).toFixed(2)}rem`;
  };

  const getSentimentColor = (sent: number) => {
    // Map -1 -> +1 score to red -> yellow -> green
    if (sent >= 0.1) {
      // Emerald Green shades
      const opacity = 0.4 + (sent * 0.6); // stronger sentiment = brighter color
      return `rgba(16, 185, 129, ${opacity.toFixed(2)})`;
    } else if (sent <= -0.1) {
      // Red shades
      const opacity = 0.4 + (Math.abs(sent) * 0.6);
      return `rgba(239, 68, 68, ${opacity.toFixed(2)})`;
    } else {
      // Neutral amber/gray
      return 'rgba(245, 158, 11, 0.7)';
    }
  };

  return (
    <div className="glass-card animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '20px', fontFamily: 'var(--font-title)' }}>
        {title}
      </h3>
      
      <div style={{
        flex: 1,
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '12px 20px',
        padding: '10px'
      }}>
        {words.map((item, idx) => {
          const color = getSentimentColor(item.sentiment);
          const fontSize = getFontSize(item.value);
          const sentLabel = item.sentiment > 0.05 ? 'Positive' : item.sentiment < -0.05 ? 'Negative' : 'Neutral';
          
          return (
            <span
              key={idx}
              className="word-cloud-tag"
              style={{
                fontSize,
                color,
                fontWeight: item.value > minVal + valRange * 0.5 ? 700 : 500,
                cursor: 'pointer',
                transition: 'var(--transition-smooth)',
                position: 'relative'
              }}
              title={`Frequency: ${item.value} | Sentiment: ${item.sentiment.toFixed(2)} (${sentLabel})`}
            >
              {item.text}
            </span>
          );
        })}
      </div>

      <style>{`
        .word-cloud-tag:hover {
          transform: scale(1.18);
          filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.25));
          z-index: 10;
        }
      `}</style>
    </div>
  );
};
export default WordCloud;
