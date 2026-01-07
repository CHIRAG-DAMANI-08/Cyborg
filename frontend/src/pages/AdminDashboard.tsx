import { useState, useEffect } from "react";
import { Users, Send, Activity, ArrowLeft, Mail, LogOut } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../api/client";

interface Subscriber {
  id: string;
  email: string;
  delivery_hour: number;
  delivery_minute: number;
  timezone: string;
  subscribed_at: string;
}

interface DeliveryLog {
  id: string;
  subscriber_email: string;
  status: 'success' | 'failed';
  delivery_time: string;
  articles_count: number;
}

interface Article {
  id: string;
  source: string;
  title: string;
}

type AuthState = 'checking' | 'login' | 'waiting' | 'authenticated';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [loginEmail, setLoginEmail] = useState('');
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [logs, setLogs] = useState<DeliveryLog[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [triggering, setTriggering] = useState(false);

  // Check for magic link token or existing session on mount
  useEffect(() => {
    const token = searchParams.get('token');
    const savedSession = localStorage.getItem('cyborg_admin_session');

    if (token) {
      // Verify magic link token
      verifyToken(token);
    } else if (savedSession) {
      // Verify existing session
      verifySession(savedSession);
    } else {
      setAuthState('login');
    }
  }, []);

  const verifyToken = async (token: string) => {
    try {
      const res = await api.post('/admin/verify-token', { token });
      if (res.data.ok && res.data.sessionId) {
        localStorage.setItem('cyborg_admin_session', res.data.sessionId);
        setSearchParams({}); // Remove token from URL
        setAuthState('authenticated');
        fetchData();
      }
    } catch (error) {
      toast.error('Invalid or expired login link');
      setSearchParams({});
      setAuthState('login');
    }
  };

  const verifySession = async (sessionId: string) => {
    try {
      const res = await api.post('/admin/verify-session', { sessionId });
      if (res.data.ok) {
        setAuthState('authenticated');
        fetchData();
      }
    } catch (error) {
      localStorage.removeItem('cyborg_admin_session');
      setAuthState('login');
    }
  };

  const requestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim()) return;

    try {
      await api.post('/admin/request-access', { email: loginEmail.trim() });
      setAuthState('waiting');
      toast.success('Check your email for a login link!');
    } catch (error) {
      toast.error('Failed to send login link');
    }
  };

  const logout = async () => {
    const sessionId = localStorage.getItem('cyborg_admin_session');
    try {
      await api.post('/admin/logout', { sessionId });
    } catch (error) {
      // Ignore errors
    }
    localStorage.removeItem('cyborg_admin_session');
    setAuthState('login');
    setLoginEmail('');
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subsRes, logsRes, articlesRes] = await Promise.all([
        api.get('/subscribers'),
        api.get('/delivery-logs'),
        api.get('/preview-articles')
      ]);

      setSubscribers(subsRes.data);
      setLogs(logsRes.data);
      setArticles(articlesRes.data.articles || []);
    } catch (error) {
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  const triggerManualDigest = async () => {
    setTriggering(true);
    try {
      await api.post('/trigger-digest');
      toast.success("Cyborg digest triggered! Check logs in a moment.");
      setTimeout(() => fetchData(), 5000);
    } catch (error) {
      toast.error("Failed to trigger digest");
    } finally {
      setTriggering(false);
    }
  };

  // Login screen
  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="font-mono text-primary animate-pulse">Checking access...</div>
      </div>
    );
  }

  if (authState === 'login' || authState === 'waiting') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-black border border-border p-8">
          <div className="text-center mb-8">
            <h1 className="font-mono text-primary text-2xl font-bold tracking-widest mb-2">
              CYBORG
            </h1>
            <p className="text-muted-foreground text-sm">Admin Access</p>
          </div>

          {authState === 'waiting' ? (
            <div className="text-center">
              <Mail className="w-12 h-12 text-primary mx-auto mb-4" strokeWidth={1.5} />
              <h2 className="text-foreground font-mono text-lg mb-2">Check Your Email</h2>
              <p className="text-muted-foreground text-sm mb-6">
                We sent a login link to <strong className="text-foreground">{loginEmail}</strong>
              </p>
              <button
                onClick={() => setAuthState('login')}
                className="text-primary text-sm hover:underline"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={requestAccess} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Admin email address"
                  className="w-full bg-background border border-border text-foreground pl-10 pr-4 py-3 font-mono text-sm focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 rounded-none font-mono uppercase tracking-wider px-6 py-3 text-sm font-bold transition-all"
              >
                Send Login Link
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="w-full text-muted-foreground hover:text-foreground text-sm py-2"
              >
                ← Back to Home
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // Dashboard (authenticated)
  if (loading && subscribers.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="font-mono text-primary animate-pulse">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/")}
              className="text-muted-foreground hover:text-primary transition-colors"
              data-testid="back-button"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <div className="font-mono text-primary text-sm font-bold tracking-widest">
              CYBORG / ADMIN
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-black border border-border p-6" data-testid="stat-subscribers">
            <div className="flex items-center justify-between mb-4">
              <Users className="w-6 h-6 text-primary" strokeWidth={1.5} />
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
                Active
              </span>
            </div>
            <div className="text-4xl font-bold font-mono text-foreground">
              {subscribers.length}
            </div>
            <div className="text-sm text-muted-foreground mt-2">Subscribers</div>
          </div>

          <div className="bg-black border border-border p-6" data-testid="stat-articles">
            <div className="flex items-center justify-between mb-4">
              <Activity className="w-6 h-6 text-primary" strokeWidth={1.5} />
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
                Latest
              </span>
            </div>
            <div className="text-4xl font-bold font-mono text-foreground">
              {articles.length}
            </div>
            <div className="text-sm text-muted-foreground mt-2">Articles Cached</div>
          </div>

          <div className="bg-black border border-border p-6" data-testid="stat-deliveries">
            <div className="flex items-center justify-between mb-4">
              <Send className="w-6 h-6 text-primary" strokeWidth={1.5} />
              <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
                Recent
              </span>
            </div>
            <div className="text-4xl font-bold font-mono text-foreground">
              {logs.filter(l => l.status === 'success').length}
            </div>
            <div className="text-sm text-muted-foreground mt-2">Successful Deliveries</div>
          </div>
        </div>

        <div className="bg-black border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-mono font-bold text-foreground">ACTIONS</h2>
          </div>
          <button
            onClick={triggerManualDigest}
            disabled={triggering}
            className="bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-primary/50 rounded-none font-mono uppercase tracking-wider px-8 py-4 h-auto text-sm font-bold transition-all active:translate-y-1"
            data-testid="trigger-digest-button"
          >
            {triggering ? "Triggering..." : "Trigger Digest Now"}
          </button>
        </div>

        <div className="bg-black border border-border p-6">
          <h2 className="text-xl font-mono font-bold text-foreground mb-6">SUBSCRIBERS</h2>
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="subscribers-table">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Email
                  </th>
                  <th className="text-left py-3 px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Delivery Time
                  </th>
                  <th className="text-left py-3 px-4 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    Subscribed
                  </th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((sub) => (
                  <tr key={sub.id} className="border-b border-border hover:bg-secondary/30 transition-colors">
                    <td className="py-3 px-4 text-sm text-foreground">{sub.email}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground font-mono">
                      {String(sub.delivery_hour).padStart(2, '0')}:{String(sub.delivery_minute).padStart(2, '0')} {sub.timezone}
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {new Date(sub.subscribed_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {subscribers.length === 0 && (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-subscribers">
                No active subscribers yet
              </div>
            )}
          </div>
        </div>

        <div className="bg-black border border-border p-6">
          <h2 className="text-xl font-mono font-bold text-foreground mb-6">DELIVERY LOGS</h2>
          <div className="space-y-3" data-testid="delivery-logs">
            {logs.slice(0, 10).map((log) => (
              <div key={log.id} className="border-l-2 border-primary pl-4 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{log.subscriber_email}</span>
                  <span className={`font-mono text-xs uppercase px-2 py-1 ${
                    log.status === 'success' 
                      ? 'text-primary bg-primary/10 border border-primary/30' 
                      : 'text-destructive bg-destructive/10 border border-destructive/30'
                  }`}>
                    {log.status}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {new Date(log.delivery_time).toLocaleString()} • {log.articles_count} articles
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-logs">
                No delivery logs yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
