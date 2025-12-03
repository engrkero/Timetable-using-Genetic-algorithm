
import React, { useState } from 'react';
import { User, NotificationPreferences } from '../types';
import { Bell, Mail, Save, BellRing, CheckCircle, Smartphone } from 'lucide-react';

interface Props {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
  onSimulateAlert: () => void;
}

export const UserSettings: React.FC<Props> = ({ user, onUpdateUser, onSimulateAlert }) => {
  const [email, setEmail] = useState(user.email);
  const [preferences, setPreferences] = useState<NotificationPreferences>(user.notificationPreferences);
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    const updatedUser: User = {
      ...user,
      email: email,
      notificationPreferences: preferences
    };
    onUpdateUser(updatedUser);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <div className="mb-8">
        <h2 className="text-3xl font-display font-bold text-slate-900 flex items-center gap-3">
          <Smartphone className="text-purple-600" /> Notification Hub
        </h2>
        <p className="text-slate-500 mt-1">Configure how you want to be alerted about upcoming lectures.</p>
      </div>

      <div className="glass-panel p-8 rounded-2xl border border-slate-200 space-y-8 bg-white">
        
        {/* Contact Info */}
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
            <Mail size={18} className="text-indigo-600" /> Contact Information
          </h3>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase">Email Address</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all"
              placeholder="your.email@university.edu"
            />
            <p className="text-xs text-slate-400">Alerts will be sent to this address.</p>
          </div>
        </div>

        <div className="h-px bg-slate-100"></div>

        {/* Alert Preferences */}
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-4">
            <Bell size={18} className="text-emerald-600" /> Alert Timing
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             {/* 1 Hour Toggle */}
             <div 
                className={`p-4 rounded-xl border cursor-pointer transition-all ${preferences.notify1Hour ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}
                onClick={() => setPreferences({...preferences, notify1Hour: !preferences.notify1Hour})}
             >
                <div className="flex justify-between items-center mb-2">
                   <span className="font-bold">1 Hour Before</span>
                   {preferences.notify1Hour && <CheckCircle size={16} className="text-indigo-600" />}
                </div>
                <p className="text-xs opacity-70">Receive a reminder 60 minutes prior to class start.</p>
             </div>

             {/* 30 Min Toggle */}
             <div 
                className={`p-4 rounded-xl border cursor-pointer transition-all ${preferences.notify30Min ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}
                onClick={() => setPreferences({...preferences, notify30Min: !preferences.notify30Min})}
             >
                <div className="flex justify-between items-center mb-2">
                   <span className="font-bold">30 Mins Before</span>
                   {preferences.notify30Min && <CheckCircle size={16} className="text-purple-600" />}
                </div>
                <p className="text-xs opacity-70">Receive a reminder 30 minutes prior to class start.</p>
             </div>

             {/* 15 Min Toggle */}
             <div 
                className={`p-4 rounded-xl border cursor-pointer transition-all ${preferences.notify15Min ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'}`}
                onClick={() => setPreferences({...preferences, notify15Min: !preferences.notify15Min})}
             >
                <div className="flex justify-between items-center mb-2">
                   <span className="font-bold">15 Mins Before</span>
                   {preferences.notify15Min && <CheckCircle size={16} className="text-emerald-600" />}
                </div>
                <p className="text-xs opacity-70">Urgent reminder 15 minutes prior to class start.</p>
             </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col md:flex-row gap-4 pt-4">
          <button 
            onClick={handleSave}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            {isSaved ? <CheckCircle size={18} /> : <Save size={18} />}
            {isSaved ? 'Preferences Saved' : 'Save Changes'}
          </button>
          
          <button 
            onClick={onSimulateAlert}
            className="flex-1 bg-white hover:bg-slate-50 text-slate-600 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-200 shadow-sm"
          >
            <BellRing size={18} />
            Test Alert System
          </button>
        </div>

      </div>
    </div>
  );
};
