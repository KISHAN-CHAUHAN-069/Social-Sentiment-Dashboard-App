import { useState, useEffect } from 'react';
import { AreaChart, Settings, TrendingUp, Palette } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import SavedKeywords from './pages/SavedKeywords';
import { getActiveAlerts } from './api';

function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'watchlist'>('dashboard');
  const [activeAlertsCount, setActiveAlertsCount] = useState<number>(0);
  const [theme, setTheme] = useState<string>(() => localStorage.getItem('app-theme') || 'theme-slate');
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const themes = [
    { id: 'theme-slate', name: 'Slate Obsidian', color: '#6366f1' },
    { id: 'theme-cyberpunk', name: 'Cyberpunk Classic', color: '#8b5cf6' },
    { id: 'theme-emerald', name: 'Emerald Forest', color: '#10b981' },
    { id: 'theme-sunset', name: 'Sunset Amber', color: '#f59e0b' },
    { id: 'theme-light', name: 'Nordic Light', color: '#2563eb' },
  ];

  const checkAlerts = async () => {
    try {
      const data = await getActiveAlerts();
      setActiveAlertsCount(data.length);
    } catch (e) {
      // Quietly ignore backend offline status during initialization
    }
  };

  useEffect(() => {
    checkAlerts();
    // Poll for active alerts count every 15 seconds
    const interval = setInterval(checkAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.className = '';
    root.classList.add(theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Header / Navigation Bar */}
      <nav>
        <div className="nav-logo">
          <TrendingUp size={24} style={{ color: 'var(--secondary)' }} />
          <span style={{ fontWeight: 800 }}>SOCIAL SENTIMENT</span>
          <span style={{ fontWeight: 300, fontSize: '15px', borderLeft: '1px solid rgba(255,255,255,0.15)', paddingLeft: '8px', color: 'var(--text-muted)' }}>DASHBOARD</span>
        </div>
        
        <div className="nav-links" style={{ alignItems: 'center' }}>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          >
            <AreaChart size={16} />
            <span>Dashboard</span>
          </button>
          
          <button
            onClick={() => setActiveTab('watchlist')}
            className={`nav-btn ${activeTab === 'watchlist' ? 'active' : ''}`}
            style={{ position: 'relative' }}
          >
            <Settings size={16} />
            <span>Watchlist</span>
            {activeAlertsCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                background: 'var(--neg-color)',
                color: 'white',
                fontSize: '9px',
                fontWeight: 800,
                borderRadius: '50%',
                width: '16px',
                height: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 6px var(--neg-color)'
              }}>
                {activeAlertsCount}
              </span>
            )}
          </button>

          {/* Theme Selector */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              className="nav-btn"
              style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--border-glass)',
                padding: '10px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Change Theme"
            >
              <Palette size={16} style={{ color: 'var(--primary)' }} />
            </button>

            {showThemeMenu && (
              <div 
                className="glass-card" 
                style={{
                  position: 'absolute',
                  top: '48px',
                  right: '0',
                  width: '200px',
                  padding: '12px',
                  zIndex: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                  borderColor: 'var(--border-glass)'
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', paddingLeft: '8px', marginBottom: '4px', letterSpacing: '0.5px' }}>
                  Select Theme
                </span>
                {themes.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTheme(t.id);
                      setShowThemeMenu(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: theme === t.id ? 'var(--primary-glow)' : 'transparent',
                      border: 'none',
                      color: theme === t.id ? 'var(--text-main)' : 'var(--text-muted)',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                      width: '100%',
                      textAlign: 'left',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <span style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: t.color,
                      display: 'inline-block'
                    }} />
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1, paddingBottom: '60px' }}>
        {activeTab === 'dashboard' ? <Dashboard /> : <SavedKeywords />}
      </main>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '24px',
        borderTop: '1px solid var(--border-glass)',
        fontSize: '12px',
        color: 'var(--text-dark)',
        background: 'rgba(7, 10, 19, 0.4)',
        backdropFilter: 'blur(5px)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '8px' }}>
          <span>VADER scoring</span>
          <span>•</span>
          <span>FastAPI backend</span>
          <span>•</span>
          <span>React frontend</span>
        </div>
        <div>Social Sentiment Dashboard © 2026. Made with Google Gemini.</div>
      </footer>
    </div>
  );
}

export default App;
