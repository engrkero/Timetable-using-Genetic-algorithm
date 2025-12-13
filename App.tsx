
import React, { useState, useEffect, useRef } from 'react';
import { Layout } from './components/Layout';
import { TimetableView } from './components/TimetableView';
import { DataManager } from './components/DataManager';
import { UserSettings } from './components/UserSettings';
import { User, UserRole, AppState, Schedule } from './types';
import { db, mockLogin } from './services/mockDb';
import { GeneticScheduler } from './services/ga';
import { ArrowRight, Hexagon, Shield, User as UserIcon, GraduationCap, Lock, X } from 'lucide-react';

const ADMIN_PASSCODE = "Big-K310703@";

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('timetable');
  const [notification, setNotification] = useState<string | null>(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [loginError, setLoginError] = useState('');

  const [appState, setAppState] = useState<AppState>({
    courses: [],
    rooms: [],
    lecturers: [],
    timeSlots: [],
    definedDepartments: [],
    activeSession: "2023/2024",
    activeSemester: "1",
    generatedSchedule: null,
    isGenerating: false,
    generationProgress: 0,
    bestFitness: 0,
    gaConfig: { populationSize: 50, mutationRate: 0.1, elitismCount: 2, maxGenerations: 50 }
  });

  const schedulerRef = useRef<GeneticScheduler | null>(null);

  useEffect(() => {
    const loadData = async () => {
      const data = await db.getInitialData();
      setAppState(prev => ({ ...prev, ...data }));
    };
    loadData();
  }, []);

  const handleLogin = async (role: UserRole) => {
    if (role === UserRole.ADMIN) {
      setShowAdminLogin(true);
      return;
    }
    const u = await mockLogin(role);
    setUser(u);
    setActiveTab('timetable');
  };

  const handleAdminAuth = async () => {
      if (passcodeInput === ADMIN_PASSCODE) {
          const u = await mockLogin(UserRole.ADMIN);
          setUser(u);
          setActiveTab('timetable');
          setShowAdminLogin(false);
          setPasscodeInput('');
          setLoginError('');
      } else {
          setLoginError('Invalid Passcode. Access Denied.');
      }
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleUpdateUser = (updatedUser: User) => {
      setUser(updatedUser);
      // In a real app, we would save this to DB here
  };

  const handleSimulateAlert = () => {
      if (!user) return;
      const alertTime = user.notificationPreferences.notify15Min ? '15 minutes' : 
                        user.notificationPreferences.notify30Min ? '30 minutes' : '1 hour';
      
      setNotification(`Simulation: Lecture CS101 starting in ${alertTime}. Check your email at ${user.email}`);
      setTimeout(() => setNotification(null), 5000);
  };

  const refreshData = async () => {
    const data = await db.getInitialData();
    setAppState(prev => ({ ...prev, ...data }));
  };

  const handleGenerate = async () => {
    if (appState.isGenerating) return;

    setAppState(prev => ({ ...prev, isGenerating: true, generationProgress: 0 }));

    const scheduler = new GeneticScheduler(appState, appState.gaConfig);
    let population = scheduler.generateInitialPopulation();
    
    let generation = 0;
    const maxGen = 50; // Or from config if dynamic duration needed

    const runLoop = () => {
        if (generation >= maxGen) {
            const bestSchedule = population.sort((a, b) => b.fitness - a.fitness)[0];
            db.saveSchedule(bestSchedule);
            setAppState(prev => ({ 
                ...prev, 
                isGenerating: false, 
                generatedSchedule: bestSchedule,
                generationProgress: 100 
            }));
            return;
        }

        population = scheduler.runGeneration(population);
        const bestCurrent = population[0];

        setAppState(prev => ({
            ...prev,
            generationProgress: ((generation + 1) / maxGen) * 100,
            bestFitness: bestCurrent.fitness
        }));

        generation++;
        setTimeout(runLoop, 0); 
    };

    setTimeout(runLoop, 100);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Ambient Background */}
        <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-indigo-100/50 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-100/50 rounded-full blur-[100px]"></div>

        <div className="glass-panel w-full max-w-md p-8 rounded-3xl border border-white/50 shadow-2xl relative z-10 bg-white/60">
            <div className="text-center mb-10">
                <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-xl shadow-indigo-200 rotate-3 hover:rotate-6 transition-transform">
                    <Hexagon className="text-white w-10 h-10" strokeWidth={2.5} />
                </div>
                <h1 className="text-3xl font-display font-bold text-slate-800 tracking-tight">SchedGenius</h1>
                <p className="text-slate-500 mt-2 text-sm">Decentralized Academic Scheduling Protocol</p>
            </div>
            
            <div className="space-y-4">
                <button 
                    onClick={() => handleLogin(UserRole.ADMIN)}
                    className="w-full p-4 bg-white border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 rounded-xl transition-all group flex items-center justify-between shadow-sm"
                >
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600 group-hover:bg-indigo-200">
                            <Shield size={20} />
                        </div>
                        <div className="text-left">
                            <p className="font-bold text-slate-700">Admin Console</p>
                            <p className="text-xs text-slate-500">Full Access Rights</p>
                        </div>
                    </div>
                    <ArrowRight className="text-slate-300 group-hover:text-indigo-500 transition-colors" size={18} />
                </button>

                <button 
                    onClick={() => handleLogin(UserRole.LECTURER)}
                    className="w-full p-4 bg-white border border-slate-100 hover:border-purple-200 hover:bg-purple-50 rounded-xl transition-all group flex items-center justify-between shadow-sm"
                >
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-purple-100 rounded-lg text-purple-600 group-hover:bg-purple-200">
                            <UserIcon size={20} />
                        </div>
                        <div className="text-left">
                            <p className="font-bold text-slate-700">Lecturer Portal</p>
                            <p className="text-xs text-slate-500">View & Manage Schedule</p>
                        </div>
                    </div>
                    <ArrowRight className="text-slate-300 group-hover:text-purple-500 transition-colors" size={18} />
                </button>

                <button 
                    onClick={() => handleLogin(UserRole.STUDENT)}
                    className="w-full p-4 bg-white border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50 rounded-xl transition-all group flex items-center justify-between shadow-sm"
                >
                    <div className="flex items-center gap-4">
                        <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600 group-hover:bg-emerald-200">
                            <GraduationCap size={20} />
                        </div>
                        <div className="text-left">
                            <p className="font-bold text-slate-700">Student Access</p>
                            <p className="text-xs text-slate-500">View Timetables</p>
                        </div>
                    </div>
                    <ArrowRight className="text-slate-300 group-hover:text-emerald-500 transition-colors" size={18} />
                </button>
            </div>

            <div className="mt-8 text-center">
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">Powered by Genetic Algorithms</p>
            </div>
        </div>

        {/* Admin Login Modal */}
        {showAdminLogin && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white border border-slate-200 p-8 rounded-2xl w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                            <Lock size={20} className="text-indigo-600"/> Security Check
                        </h3>
                        <button onClick={() => {setShowAdminLogin(false); setLoginError(''); setPasscodeInput('');}} className="text-slate-400 hover:text-slate-600">
                            <X size={20} />
                        </button>
                    </div>
                    <p className="text-slate-500 text-sm mb-4">Enter system passcode to access administrator privileges.</p>
                    
                    <input 
                        type="password" 
                        value={passcodeInput}
                        onChange={(e) => setPasscodeInput(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all mb-4 font-mono tracking-widest text-center"
                        placeholder="••••••••"
                        autoFocus
                        onKeyDown={(e) => e.key === 'Enter' && handleAdminAuth()}
                    />
                    
                    {loginError && <p className="text-rose-500 text-xs text-center mb-4">{loginError}</p>}

                    <button 
                        onClick={handleAdminAuth}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-md"
                    >
                        Authenticate
                    </button>
                </div>
            </div>
        )}
      </div>
    );
  }

  return (
    <Layout 
        user={user} 
        onLogout={handleLogout} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        notification={notification}
    >
      {activeTab === 'timetable' && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <TimetableView data={appState} user={user} />
        </div>
      )}
      
      {activeTab === 'manage' && user.role === UserRole.ADMIN && (
        <DataManager 
            data={appState} 
            onRefresh={refreshData} 
            onGenerate={handleGenerate} 
        />
      )}

      {activeTab === 'settings' && (
          <UserSettings 
            user={user} 
            onUpdateUser={handleUpdateUser} 
            onSimulateAlert={handleSimulateAlert}
          />
      )}
    </Layout>
  );
};

export default App;
