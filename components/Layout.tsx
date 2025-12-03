
import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { LogOut, Calendar, Database, Menu, X, Hexagon, Settings, Bell } from 'lucide-react';

interface LayoutProps {
  user: User | null;
  onLogout: () => void;
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (t: string) => void;
  notification: string | null;
}

export const Layout: React.FC<LayoutProps> = ({ user, onLogout, children, activeTab, setActiveTab, notification }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (!user) return <div className="min-h-screen bg-slate-50 flex items-center justify-center">{children}</div>;

  const NavItem = ({ id, label, icon: Icon }: { id: string, label: string, icon: any }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        setIsMobileMenuOpen(false);
      }}
      className={`flex items-center space-x-3 px-4 py-3 rounded-xl w-full transition-all duration-200 border ${
        activeTab === id 
        ? 'bg-indigo-50 border-indigo-200 text-indigo-600 shadow-sm' 
        : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'
      }`}
    >
      <Icon size={20} />
      <span className="font-medium tracking-wide">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex overflow-hidden">
      
      {/* Toast Notification */}
      {notification && (
          <div className="fixed top-6 right-6 z-50 animate-in slide-in-from-right fade-in duration-300">
              <div className="bg-white/90 backdrop-blur-md border border-indigo-100 p-4 rounded-xl shadow-2xl flex items-center gap-4 max-w-sm">
                  <div className="p-2 bg-indigo-100 rounded-full text-indigo-600">
                      <Bell size={20} />
                  </div>
                  <div>
                      <h4 className="text-sm font-bold text-slate-900">Upcoming Lecture Alert</h4>
                      <p className="text-xs text-slate-500">{notification}</p>
                  </div>
              </div>
          </div>
      )}

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 w-full z-30 glass-panel border-b border-slate-200 px-4 py-3 flex items-center justify-between no-print">
         <div className="flex items-center space-x-2">
            <Hexagon className="text-indigo-600" fill="currentColor" size={24} fillOpacity={0.1} />
            <span className="text-xl font-bold font-display tracking-tight text-slate-900">
              SchedGenius
            </span>
         </div>
         <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-500">
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
         </button>
      </div>

      {/* Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
            className="fixed inset-0 bg-black/20 z-20 md:hidden backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:relative z-30 w-72 h-full glass-panel border-r border-slate-200 flex flex-col transition-transform duration-300 ease-in-out no-print bg-white/50
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-8 pb-4">
          <div className="flex items-center space-x-3 mb-8">
            <div className="relative">
                <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-20"></div>
                <Hexagon className="relative text-indigo-600 z-10" fill="currentColor" size={32} fillOpacity={0.1} />
            </div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900">
              Sched<span className="text-indigo-600">Genius</span>
            </h1>
          </div>
          
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mb-2">
            <p className="text-xs text-indigo-500 uppercase font-semibold tracking-wider mb-1">Current Role</p>
            <div className="flex items-center justify-between">
                <span className="font-display font-bold text-slate-800">{user.role}</span>
                <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)] animate-pulse"></div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <NavItem id="timetable" label="Timetable" icon={Calendar} />
          {user.role === UserRole.ADMIN && (
            <NavItem id="manage" label="Manage Data" icon={Database} />
          )}
          <NavItem id="settings" label="Settings" icon={Settings} />
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center p-3 mb-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold shadow-md">
              {user.name.charAt(0)}
            </div>
            <div className="ml-3 overflow-hidden">
              <p className="text-sm font-medium text-slate-700 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.email || 'No email set'}</p>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="flex items-center justify-center space-x-2 text-rose-500 hover:text-rose-600 hover:bg-rose-50 px-4 py-3 w-full rounded-xl transition-all duration-200"
          >
            <LogOut size={18} />
            <span className="font-medium">Disconnect</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 w-full md:w-auto overflow-y-auto h-screen pt-16 md:pt-0 relative bg-slate-50">
        {/* Background Gradients */}
        <div className="fixed top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none no-print">
            <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-purple-200/20 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] bg-indigo-200/20 rounded-full blur-[100px]"></div>
        </div>
        
        <div className="max-w-7xl mx-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
