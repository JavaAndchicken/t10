import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Fingerprint,
  Cpu,
  Settings,
  Compass,
  Bell,
  Database,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/reports', label: '检测报告', icon: FileText },
  { to: '/fingerprints', label: '指纹库管理', icon: Fingerprint },
  { to: '/probe', label: '探针脚本', icon: Cpu },
  { to: '/settings', label: '系统设置', icon: Settings },
];

export default function AppLayout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-200">
      <div className="fixed inset-0 bg-overlay-grid opacity-60 pointer-events-none" />
      <div className="fixed inset-0 bg-radial-glow pointer-events-none" />

      <aside className="relative w-64 shrink-0 border-r border-slate-800/80 bg-slate-900/70 backdrop-blur-xl">
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 via-accent-cyan to-accent-purple flex items-center justify-center shadow-glow">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">BrowserCompass</h1>
              <p className="text-xs text-slate-500">兼容性预警平台</p>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'active' : ''}`
              }
            >
              <item.icon className="w-4 h-4" />
              <span className="text-sm font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-800/80">
          <div className="glass-card p-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Database className="w-3.5 h-3.5 text-accent-green" />
              <span className="font-mono">后端服务正常</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/40 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-base font-semibold text-white">
              {navItems.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)))?.label || ''}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative w-9 h-9 rounded-lg bg-slate-800/60 hover:bg-slate-750 border border-slate-750 flex items-center justify-center transition-colors">
              <Bell className="w-4 h-4 text-slate-300" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent-red rounded-full" />
            </button>
            <div className="flex items-center gap-2.5 pl-3 border-l border-slate-750">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-accent-purple flex items-center justify-center text-xs font-semibold text-white">
                QA
              </div>
              <div className="text-sm">
                <div className="text-white font-medium text-xs">测试工程师</div>
                <div className="text-slate-500 text-[10px]">browser-compass</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-8 overflow-auto relative">
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
