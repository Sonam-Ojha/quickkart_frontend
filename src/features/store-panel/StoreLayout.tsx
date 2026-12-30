import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, Zap, Store } from 'lucide-react';
import { useStoreAuth } from './store.store';

/** Dark-store staff shell: one store, one job — keep its stock and products right. */
export function StoreLayout() {
  const navigate = useNavigate();
  const token  = useStoreAuth(s => s.token);
  const staff  = useStoreAuth(s => s.staff);
  const store  = useStoreAuth(s => s.store);
  const logout = useStoreAuth(s => s.logout);

  useEffect(() => {
    const base = document.title;
    document.title = 'Jhatpats Store';
    return () => { document.title = base; };
  }, []);

  if (!token) return <Navigate to="/login" replace />;
  const signOut = () => { logout(); navigate('/login', { replace: true }); };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-100">
      <header className="h-14 flex items-center gap-3 px-3 sm:px-5 bg-[#0F1923] shrink-0">
        <div className="w-8 h-8 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0"><Zap size={16} className="text-white" /></div>
        <div className="min-w-0 leading-tight">
          <span className="block font-bold text-white text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Jhatpats Store</span>
          <span className="flex items-center gap-1 text-[11px] text-slate-400 truncate"><Store size={11} /> {store?.name}{store?.city ? ` · ${store.city}` : ''}</span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden sm:block text-sm text-slate-300">{staff?.name}</span>
          <button onClick={signOut} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-white/10">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
