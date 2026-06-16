import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface TrendItem {
  timestamp: string;
  score: number;
  positive?: number;
  neutral?: number;
  negative?: number;
  post_count?: number;
}

interface TrendChartProps {
  data: TrendItem[];
  compareData?: TrendItem[];
  keyword?: string;
  compareKeyword?: string;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  data,
  compareData,
  keyword = 'Primary',
  compareKeyword,
}) => {
  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoStr;
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'rgba(15, 23, 42, 0.95)',
          border: '1px solid var(--border-glass)',
          padding: '12px',
          borderRadius: '8px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
          fontSize: '13px'
        }}>
          <p style={{ fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>{formatDate(label)}</p>
          {payload.map((item: any, idx: number) => (
            <p key={idx} style={{ color: item.color, display: 'flex', gap: '10px', justifyContent: 'space-between' }}>
              <span>{item.name}:</span>
              <span style={{ fontWeight: 700 }}>
                {item.value > 0 ? `+${item.value.toFixed(2)}` : item.value.toFixed(2)}
              </span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // If comparing, merge datasets by timestamp index or simply zip them
  const isCompareMode = !!compareData && !!compareKeyword;

  let mergedData: any[] = [];
  if (isCompareMode) {
    // Map data points by date for alignment
    const pointsMap: Record<string, { dateStr: string; valA?: number; valB?: number }> = {};
    
    data.forEach((d) => {
      const label = formatDate(d.timestamp);
      pointsMap[label] = { dateStr: label, valA: d.score };
    });
    
    compareData.forEach((d) => {
      const label = formatDate(d.timestamp);
      if (pointsMap[label]) {
        pointsMap[label].valB = d.score;
      } else {
        pointsMap[label] = { dateStr: label, valB: d.score };
      }
    });
    
    mergedData = Object.values(pointsMap);
  } else {
    mergedData = data.map(d => ({
      dateStr: formatDate(d.timestamp),
      score: d.score,
      positive: d.positive,
      neutral: d.neutral,
      negative: d.negative,
    }));
  }

  return (
    <div className="glass-card animate-fade-in" style={{ height: '400px', display: 'flex', flexDirection: 'column' }}>
      <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '20px', fontFamily: 'var(--font-title)' }}>
        {isCompareMode ? `Sentiment Trend: ${keyword} vs ${compareKeyword}` : `Sentiment Trend: ${keyword}`}
      </h3>
      
      <div style={{ flex: 1, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          {isCompareMode ? (
            <LineChart data={mergedData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
              <XAxis dataKey="dateStr" tick={{ fill: 'var(--text-dark)', fontSize: 11 }} />
              <YAxis domain={[-1, 1]} tick={{ fill: 'var(--text-dark)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '13px' }} />
              <Line
                name={keyword}
                type="monotone"
                dataKey="valA"
                stroke="var(--primary)"
                strokeWidth={3}
                dot={{ r: 4, stroke: 'var(--primary)', strokeWidth: 2, fill: 'var(--bg-dark)' }}
                activeDot={{ r: 6 }}
              />
              <Line
                name={compareKeyword}
                type="monotone"
                dataKey="valB"
                stroke="var(--secondary)"
                strokeWidth={3}
                dot={{ r: 4, stroke: 'var(--secondary)', strokeWidth: 2, fill: 'var(--bg-dark)' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          ) : (
            <AreaChart data={mergedData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
              <XAxis dataKey="dateStr" tick={{ fill: 'var(--text-dark)', fontSize: 11 }} />
              <YAxis domain={[-1, 1]} tick={{ fill: 'var(--text-dark)', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                name="Sentiment Score"
                type="monotone"
                dataKey="score"
                stroke="var(--primary)"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorScore)"
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
export default TrendChart;
