import { useState } from 'react';
import { useAuth, useIsAdmin } from './hooks/useAuth';
import { loginWithGoogle, logout } from './firebase';
import Registration from './components/Registration';
import AdminDashboard from './components/AdminDashboard';
import Feedback from './components/Feedback';
import Certificate from './components/Certificate';
import Verification from './components/Verification';
import { 
  ShieldCheck, LogOut, Info, BookOpen, Award, CheckCircle, 
  Users, ArrowRight, Activity, Database 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type View = 'registration' | 'admin' | 'feedback' | 'certificate' | 'verification';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [currentView, setCurrentView] = useState<View>('registration');

  // Handle routing for verification page
  const path = window.location.pathname;
  if (path.startsWith('/verify/')) {
    const hash = path.split('/verify/')[1];
    return <Verification certificateHash={hash} />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F172A] font-sans">
        <div className="text-xl animate-pulse text-blue-500 font-mono tracking-widest uppercase">INITIALIZING VAULT...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 font-sans pb-12">
      {/* Navigation - Bento Modernized */}
      <nav className="bg-[#0F172A]/80 backdrop-blur-md sticky top-0 z-50 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">Campus<span className="text-blue-500">Vault</span></h1>
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">v2.4.0 Stable</p>
          </div>
        </div>
        
        <div className="flex items-center gap-6">
          {!user ? (
            <button 
              onClick={() => loginWithGoogle()}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-sm transition-all active:scale-95 shadow-lg shadow-blue-500/20"
            >
              LOGIN
            </button>
          ) : (
            <div className="flex items-center gap-6">
              <div className="hidden md:flex gap-4">
                {[
                  { id: 'registration', label: 'Register', icon: <BookOpen className="w-4 h-4" /> },
                  { id: 'feedback', label: 'Feedback', icon: <Info className="w-4 h-4" /> },
                  { id: 'certificate', label: 'Vault', icon: <Award className="w-4 h-4" /> },
                ].map(item => (
                  <button 
                    key={item.id}
                    onClick={() => setCurrentView(item.id as View)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold uppercase transition-all ${
                      currentView === item.id 
                      ? 'bg-blue-600/10 text-blue-400 border border-blue-500/30' 
                      : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                
                {isAdmin && (
                  <button 
                    onClick={() => setCurrentView('admin')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold uppercase transition-all ${
                      currentView === 'admin' 
                      ? 'bg-red-600/10 text-red-400 border border-red-500/30' 
                      : 'text-red-500/50 hover:text-red-400'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin
                  </button>
                )}
              </div>
              
              <div className="flex items-center gap-4 pl-6 border-l border-slate-800">
                <div className="text-right hidden sm:block">
                  <p className="text-[11px] font-bold text-slate-100">{user.displayName}</p>
                  <p className="text-[9px] font-mono text-emerald-400 animate-pulse uppercase">System Active</p>
                </div>
                <button onClick={() => logout()} className="text-slate-500 hover:text-red-400 transition-colors">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 lg:p-10">
        {!user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-12">
            <motion.div 
              className="lg:col-span-12 xl:col-span-7"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <span className="inline-block bg-blue-600/10 text-blue-400 border border-blue-500/30 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-6">
                Next-Gen Event Protocol
              </span>
              <h2 className="text-5xl md:text-8xl font-extrabold leading-tight tracking-tighter mb-8 bg-gradient-to-br from-white to-slate-500 bg-clip-text text-transparent">
                SECURE CAMPUS <br />
                LOGISTICS.
              </h2>
              <p className="text-lg text-slate-400 mb-10 max-w-xl leading-relaxed">
                Vault certificates, track real-time attendance, and manage high-stakes campus events with cryptographic certainty.
              </p>
              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => loginWithGoogle()}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-xl shadow-blue-600/25 flex items-center gap-3"
                >
                  INITIALIZE ACCOUNT <ArrowRight className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3 px-6 py-4 bg-slate-800/50 border border-slate-700 rounded-xl">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <span className="text-xs font-mono text-slate-300">ISO-27001 SECURED</span>
                </div>
              </div>
            </motion.div>
            
            <motion.div 
              className="lg:col-span-12 xl:col-span-5 grid grid-cols-2 gap-4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="bento-card col-span-2 flex items-center justify-between">
                <div>
                  <h3 className="text-emerald-400 font-bold uppercase text-[10px] tracking-widest mb-1">Status</h3>
                  <p className="text-2xl font-bold">LIVE ENGINE</p>
                </div>
                <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center">
                  <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
                </div>
              </div>
              
              <div className="bento-card">
                <Award className="w-8 h-8 text-blue-500 mb-4" />
                <h4 className="text-sm font-bold mb-1">Verify</h4>
                <p className="text-[10px] text-slate-500 uppercase">QR Hash Security</p>
              </div>
              
              <div className="bento-card">
                <Users className="w-8 h-8 text-emerald-500 mb-4" />
                <h4 className="text-sm font-bold mb-1">Scale</h4>
                <p className="text-[10px] text-slate-500 uppercase">10k+ Concurrent</p>
              </div>
            </motion.div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="min-h-[60vh]"
            >
              {currentView === 'registration' && <Registration />}
              {currentView === 'admin' && isAdmin && <AdminDashboard />}
              {currentView === 'feedback' && <Feedback />}
              {currentView === 'certificate' && <Certificate />}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Footer Info */}
      <footer className="max-w-7xl mx-auto px-6 pt-12 border-t border-slate-800 flex justify-between items-center text-[10px] font-mono text-slate-600 uppercase tracking-widest">
        <div className="flex gap-8">
          <span>CampusVault Protocol v2.4</span>
          <span className="hidden md:inline">Node: Global-Edge-01</span>
        </div>
        <div className="flex items-center gap-2">
           <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
           Connection Encrypted
        </div>
      </footer>
    </div>
  );
}


