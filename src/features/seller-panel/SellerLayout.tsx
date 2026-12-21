import { useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, IndianRupee, Settings, LogOut, Loader2, Menu, X, Zap, Store, ChevronDown, ClipboardList } from 'lucide-react';
import { useSellerStore } from './seller.store';
import { sellerApi, Shop } from './api';
import { cn } from '../../lib/utils';

export interface SellerOutletContext {
  shop: Shop | null;
  setShop: (s: Shop) => void;
  refreshShop: () => void;
}

const NAV = [
  { to: '/seller',          label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/seller/orders',   label: 'Orders',    icon: ClipboardList },
  { to: '/seller/products', label: 'Products',  icon: Package },
  { to: '/seller/payouts',  label: 'Payouts',   icon: IndianRupee },
  { to: '/seller/settings', label: 'Settings',  icon: Settings },
];

/** Grocery seller shell — same look as the restaurant panel. */
export function SellerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const token  = useSellerStore(s => s.token);
  const staff  = useSellerStore(s => s.staff);
  const logout = useSellerStore(s => s.logout);
  const [shop, setShop] = useState<Shop | null>(null);
  const [toggling, setToggling] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const refreshShop = useCallback(() => { sellerApi.shop().then(setShop).catch(() => {}); }, []);
  useEffect(() => { if (token) refreshShop(); }, [token, refreshShop]);
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => {
    const base = document.title;
    document.title = 'Jhatpats Seller';
    return () => { document.title = base; };
  }, []);

  if (!token) return <Navigate to="/login" replace />;

  const toggleOpen = async () => {
    if (!shop) return;
    setToggling(true);
    try { setShop(await sellerApi.updateShop({ isOpen: !shop.isOpen })); }
    catch {} finally { setToggling(false); }
  };
  const signOut = () => { logout(); navigate('/login', { replace: true }); };
  const open = shop?.isOpen ?? false;
  const current = NAV.find(n => n.end ? location.pathname === n.to : location.pathname.startsWith(n.to));

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <div className={`fixed inset-0 z-30 bg-slate-900/50 transition-opacity lg:hidden ${mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setMobileOpen(false)} />

      <aside className={cn(
        'flex flex-col h-full bg-[#0F1923] select-none shrink-0 transition-transform duration-300',
        'fixed inset-y-0 left-0 z-40 w-64 max-w-[80vw] lg:static lg:z-auto lg:w-60 lg:translate-x-0',
        mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full',
      )}>
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-[#EA580C] flex items-center justify-center shrink-0"><Zap size={16} className="text-white" /></div>
          <div className="min-w-0">
            <span className="font-bold text-white text-sm" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Jhatpats</span>
            <span className="block text-[10px] text-slate-400 leading-none">Seller Panel</span>
          </div>
          <button onClick={() => setMobileOpen(false)} className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 lg:hidden" aria-label="Close menu"><X size={18} /></button>
        </div>

        <div className="mx-3 mt-3 rounded-xl bg-white/5 border border-white/10 p-3 flex items-center gap-2.5">
          {shop?.imageUrl
            ? <img src={shop.imageUrl} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0" />
            : <div className="w-9 h-9 rounded-lg bg-[#EA580C]/20 text-[#FB923C] flex items-center justify-center shrink-0"><Store size={16} /></div>}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">{shop?.name ?? '…'}</div>
            <div className={`text-[11px] font-medium ${open ? 'text-green-400' : 'text-slate-400'}`}>
              {!shop?.isActive && shop ? '● Hidden by Jhatpats' : open ? (shop?.openNow === false ? 'Open · outside hours' : '● Open') : '● Closed'}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cn(
                'flex items-center gap-3 px-3 py-2.5 lg:py-2 rounded-lg text-sm transition-colors',
                isActive ? 'bg-[#EA580C]/20 text-[#FB923C] font-semibold' : 'text-slate-400 hover:text-white hover:bg-white/5',
              )}>
              <Icon size={16} className="shrink-0" /><span className="flex-1">{label}</span>
            </NavLink>
          ))}
        </nav>
        <button onClick={signOut} className="m-3 flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5">
          <LogOut size={16} /> Sign out
        </button>
      </aside>

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <header className="h-14 flex items-center gap-2 sm:gap-4 px-3 sm:px-4 bg-white border-b border-slate-100 shrink-0">
          <button onClick={() => setMobileOpen(v => !v)} aria-label="Open menu" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"><Menu size={18} /></button>
          <h1 className="font-bold text-slate-900 text-base truncate" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{current?.label ?? 'Seller'}</h1>
          <div className="flex items-center gap-2 ml-auto">
            <button type="button" onClick={toggleOpen} disabled={!shop || toggling}
              className={`flex items-center gap-2 rounded-full pl-3 pr-1.5 py-1.5 text-xs font-bold border transition-colors disabled:opacity-70 ${
                open ? 'bg-green-50 border-green-200 text-green-700' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
              {open ? 'Shop open' : 'Shop closed'}
              <span className={`w-9 h-5 rounded-full relative ${open ? 'bg-green-600' : 'bg-slate-300'}`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform flex items-center justify-center ${open ? 'translate-x-4' : 'translate-x-0.5'}`}>
                  {toggling && <Loader2 size={10} className="animate-spin text-slate-400" />}
                </span>
              </span>
            </button>
            <div className="relative">
              <button onClick={() => setMenuOpen(v => !v)} className="flex items-center gap-2 pl-1.5 pr-2 sm:pr-3 py-1.5 rounded-lg hover:bg-slate-100">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#EA580C] to-[#0F766E] flex items-center justify-center text-white text-xs font-bold">
                  {staff?.name?.[0]?.toUpperCase() ?? 'S'}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-sm font-semibold text-slate-800 leading-none">{staff?.name ?? 'Seller'}</div>
                  <div className="text-[10px] text-slate-400 leading-none mt-0.5">Grocery Seller</div>
                </div>
                <ChevronDown size={14} className="text-slate-400 hidden sm:block" />
              </button>
              {menuOpen && (<>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-xl border border-slate-100 shadow-lg z-20 py-1 overflow-hidden">
                  <div className="px-3 py-2 border-b border-slate-50">
                    <div className="text-sm font-semibold text-slate-800 truncate">{staff?.name}</div>
                    <div className="text-xs text-slate-400 truncate">{staff?.mobile} · {shop?.name}</div>
                  </div>
                  <button onClick={signOut} className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={14} /> Sign out</button>
                </div>
              </>)}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
          <Outlet context={{ shop, setShop, refreshShop } satisfies SellerOutletContext} />
        </main>
      </div>
    </div>
  );
}
