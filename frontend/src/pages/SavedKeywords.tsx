import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Bell, AlertTriangle, CheckCircle, RefreshCw, Sliders } from 'lucide-react';
import {
  getWatchlist,
  addWatchlist,
  updateWatchlist,
  deleteWatchlist,
  getActiveAlerts,
  resolveAlert
} from '../api';
import type { WatchlistItem, AlertLog } from '../api';

export const SavedKeywords: React.FC = () => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [alerts, setAlerts] = useState<AlertLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newKeyword, setNewKeyword] = useState('');
  const [newThreshold, setNewThreshold] = useState<string>('0.0');
  const [newEmail, setNewEmail] = useState('');
  
  // Edit states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editThreshold, setEditThreshold] = useState<string>('0.0');
  const [editEmail, setEditEmail] = useState('');
  
  // Delete confirmation modal state
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [listRes, alertsRes] = await Promise.all([
        getWatchlist(),
        getActiveAlerts()
      ]);
      setWatchlist(listRes);
      setAlerts(alertsRes);
    } catch (e) {
      console.error('Failed to load watchlist or alerts', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    
    try {
      const thresholdNum = parseFloat(newThreshold);
      const emailVal = newEmail.trim() || null;
      await addWatchlist(newKeyword.trim().toLowerCase(), isNaN(thresholdNum) ? null : thresholdNum, emailVal);
      setNewKeyword('');
      setNewThreshold('0.0');
      setNewEmail('');
      loadData();
    } catch (e: any) {
      alert(e.response?.data?.detail || 'Failed to add keyword to watchlist.');
    }
  };

  const handleDeleteClick = (id: number) => {
    setDeleteConfirmId(id);
  };

  const handleDeleteConfirmed = async (id: number) => {
    try {
      await deleteWatchlist(id);
      await loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to remove keyword.');
    }
  };

  const handleStartEdit = (item: WatchlistItem) => {
    setEditingId(item.id);
    setEditThreshold(item.alert_threshold !== null ? item.alert_threshold.toString() : '0.0');
    setEditEmail(item.alert_email || '');
  };

  const handleSaveEdit = async (id: number) => {
    try {
      const thresholdNum = parseFloat(editThreshold);
      const emailVal = editEmail.trim() || null;
      await updateWatchlist(id, isNaN(thresholdNum) ? null : thresholdNum, emailVal);
      setEditingId(null);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to update alert configuration.');
    }
  };

  const handleResolveAlert = async (id: number) => {
    try {
      await resolveAlert(id);
      loadData();
    } catch (e) {
      console.error(e);
      alert('Failed to resolve alert.');
    }
  };

  return (
    <div className="animate-fade-in" style={{ padding: '24px 0', maxWidth: '1280px', margin: '0 auto', width: '92%', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Title Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-title)', marginBottom: '4px' }}>Keyword Watchlist</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Configure recurring scans, threshold alert logs, and monitor sentiments over time.</p>
        </div>
        <button onClick={loadData} className="btn-secondary" style={{ padding: '10px 14px' }} disabled={isLoading}>
          <RefreshCw size={16} className={isLoading ? 'spin-animation' : ''} />
        </button>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '32px' }} className="grid-cols-2">
        
        {/* Watchlist Cards Grid (Col 1) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, fontFamily: 'var(--font-title)', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
            Tracked Keywords ({watchlist.length})
          </h2>

          {isLoading && watchlist.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-dark)' }}>Loading watchlist registry...</div>
          ) : watchlist.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
              Your watchlist is currently empty. Pin keywords from the Dashboard search, or add one using the panel on the right.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {watchlist.map((item) => {
                const latestSnapshot = item.snapshots && item.snapshots.length > 0
                  ? item.snapshots[item.snapshots.length - 1]
                  : null;
                
                const score = latestSnapshot ? latestSnapshot.score : null;
                const scoreLabel = score !== null
                  ? score >= 0.05 ? 'Positive' : score <= -0.05 ? 'Negative' : 'Neutral'
                  : 'Pending';
                
                const scoreColor = score !== null
                  ? score >= 0.05 ? 'var(--pos-color)' : score <= -0.05 ? 'var(--neg-color)' : 'var(--neu-color)'
                  : 'var(--text-dark)';

                const isEditing = editingId === item.id;

                return (
                  <div key={item.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    {/* Top Row: Title and Delete */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <h3 style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-title)', textTransform: 'capitalize' }}>
                          {item.keyword}
                        </h3>
                        <span className="badge" style={{ background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', textTransform: 'none', border: '1px solid var(--border-glass)' }}>
                          Added {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <button onClick={() => handleDeleteClick(item.id)} className="btn-secondary" style={{ padding: '8px', color: 'var(--neg-color)', borderColor: 'rgba(239, 68, 68, 0.2)' }} title="Remove keyword">
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {/* Snapshot info block */}
                    <div style={{ display: 'flex', gap: '24px', alignItems: 'center', background: 'rgba(0,0,0,0.2)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-glass)', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-dark)', textTransform: 'uppercase', fontWeight: 600 }}>10-min Sentiment Score</span>
                        {score !== null ? (
                          <span style={{ fontSize: '24px', fontWeight: 800, color: scoreColor, fontFamily: 'var(--font-title)' }}>
                            {score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2)}
                            <span style={{ fontSize: '12px', fontWeight: 600, marginLeft: '8px', verticalAlign: 'middle' }} className={`badge ${score >= 0.05 ? 'badge-positive' : score <= -0.05 ? 'badge-negative' : 'badge-neutral'}`}>
                              {scoreLabel}
                            </span>
                          </span>
                        ) : (
                          <span style={{ fontSize: '16px', color: 'var(--text-dark)', fontStyle: 'italic' }}>Pending scheduled run...</span>
                        )}
                      </div>

                      {latestSnapshot && (
                        <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                          <div>Posts analysed: <strong style={{ color: 'var(--text-main)' }}>{latestSnapshot.post_count}</strong></div>
                          <div>Positive: <strong style={{ color: 'var(--pos-color)' }}>{Math.round(latestSnapshot.positive_score * 100)}%</strong></div>
                          <div>Negative: <strong style={{ color: 'var(--neg-color)' }}>{Math.round(latestSnapshot.negative_score * 100)}%</strong></div>
                        </div>
                      )}
                    </div>

                    {/* Alert Config Block */}
                    <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '16px' }}>
                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Alert Threshold (-1.0 to 1.0)</label>
                              <input
                                type="number"
                                step="0.05"
                                min="-1.0"
                                max="1.0"
                                className="glass-input"
                                value={editThreshold}
                                onChange={(e) => setEditThreshold(e.target.value)}
                              />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Alert Email Notification</label>
                              <input
                                type="email"
                                className="glass-input"
                                placeholder="developer@mail.com"
                                value={editEmail}
                                onChange={(e) => setEditEmail(e.target.value)}
                              />
                            </div>
                          </div>
                          
                          <div style={{ display: 'flex', gap: '10px', alignSelf: 'flex-end' }}>
                            <button onClick={() => setEditingId(null)} className="btn-secondary" style={{ padding: '8px 16px', fontSize: '13px' }}>Cancel</button>
                            <button onClick={() => handleSaveEdit(item.id)} className="btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>Save Changes</button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: item.alert_threshold !== null ? 'var(--neu-color)' : 'var(--text-dark)', fontSize: '13px' }}>
                            <Bell size={15} />
                            {item.alert_threshold !== null ? (
                              <span>
                                Alert active if score drops below <strong>{item.alert_threshold}</strong>
                                {item.alert_email && <> (sent to <strong>{item.alert_email}</strong>)</>}
                              </span>
                            ) : (
                              <span>Alerts disabled</span>
                            )}
                          </div>
                          
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Sliders size={13} />
                            <span>Configure Alert</span>
                          </button>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar panels (Col 2) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Add Keyword Form */}
          <div className="glass-card">
            <h3 style={{ fontSize: '16px', fontWeight: 600, fontFamily: 'var(--font-title)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={18} />
              <span>Track New Keyword</span>
            </h3>
            
            <form onSubmit={handleAddKeyword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Keyword/Phrase</label>
                <input
                  type="text"
                  placeholder="e.g. TypeScript 5.5"
                  className="glass-input"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Sentiment Threshold (-1.0 to 1.0)</label>
                <input
                  type="number"
                  step="0.05"
                  min="-1.0"
                  max="1.0"
                  className="glass-input"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                />
                <span style={{ fontSize: '10px', color: 'var(--text-dark)' }}>If sentiment average drops below this value, an alert logs.</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>Email Notification (Optional)</label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  className="glass-input"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: '8px', padding: '10px' }} disabled={!newKeyword.trim()}>
                Add Watchlist Target
              </button>
            </form>
          </div>

        </div>

      </div>

      {/* Active Alerts Panel */}
      <div className="glass-card" style={{ borderColor: alerts.length > 0 ? 'var(--neg-border)' : 'var(--border-glass)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-glass)', paddingBottom: '16px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 600, fontFamily: 'var(--font-title)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={18} style={{ color: alerts.length > 0 ? 'var(--neg-color)' : 'var(--text-dark)' }} />
            <span>Active Sentiment Warnings</span>
            {alerts.length > 0 && <span className="pulsing-dot" />}
          </h3>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)' }}>
            {alerts.length} warning{alerts.length !== 1 ? 's' : ''} active
          </span>
        </div>

        {alerts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-dark)', fontSize: '13px' }}>
            No warning logs triggered. All watched keyword scores are currently within threshold bounds.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {alerts.map((al) => (
              <div key={al.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(239,68,68,0.03)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: '8px', padding: '12px 18px', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxWidth: '80%' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--neg-color)', textTransform: 'capitalize' }}>
                    Warning: {al.keyword_text} (Score: {al.score.toFixed(2)} / Threshold: {al.threshold.toFixed(2)})
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{al.message}</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-dark)' }}>Logged: {new Date(al.timestamp).toLocaleString()}</span>
                </div>
                
                <button
                  onClick={() => handleResolveAlert(al.id)}
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--pos-color)', borderColor: 'rgba(16, 185, 129, 0.2)' }}
                >
                  <CheckCircle size={14} />
                  <span>Dismiss warning</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.9); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 1; filter: drop-shadow(0 0 6px var(--neg-color)); }
          100% { transform: scale(0.9); opacity: 0.5; }
        }
        .pulsing-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--neg-color);
          display: inline-block;
          margin-left: 6px;
          animation: pulse 2s infinite ease-in-out;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spin-animation {
          animation: spin 1s linear infinite;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-scale-in {
          animation: scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Modern Glassmorphic Delete Confirmation Modal */}
      {deleteConfirmId !== null && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(7, 10, 19, 0.65)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div className="glass-card animate-scale-in" style={{
            maxWidth: '440px',
            width: '90%',
            padding: '24px',
            borderColor: 'var(--neg-border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
              <div style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                padding: '12px',
                borderRadius: '50%',
                color: 'var(--neg-color)',
                display: 'inline-flex'
              }}>
                <Trash2 size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-title)', marginBottom: '8px', color: '#fff' }}>
                  Remove from Watchlist?
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', lineHeight: 1.5, margin: 0 }}>
                  Are you sure you want to stop tracking <strong>"{watchlist.find(w => w.id === deleteConfirmId)?.keyword}"</strong>? This will permanently delete all recorded sentiment history.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '4px' }}>
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="btn-secondary"
                style={{ padding: '10px 18px', fontSize: '13px', borderRadius: '8px' }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const id = deleteConfirmId;
                  setDeleteConfirmId(null);
                  handleDeleteConfirmed(id);
                }}
                className="btn-primary"
                style={{
                  padding: '10px 18px',
                  fontSize: '13px',
                  borderRadius: '8px',
                  background: 'var(--neg-color)',
                  borderColor: 'var(--neg-color)',
                  color: '#fff'
                }}
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default SavedKeywords;
