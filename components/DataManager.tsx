
import React, { useState, useEffect } from 'react';
import { AppState, Course, GaConfig, RoomType, Snapshot, Room, Lecturer } from '../types';
import { db } from '../services/mockDb';
import { LEVELS } from '../constants';
import { Plus, Trash2, Play, Activity, AlertTriangle, CheckCircle, Cpu, Settings, Save, Archive, Clock, RotateCcw, Ban, User as UserIcon, Monitor, Upload, FileText, Pencil, X, AlertCircle, Building, FlaskConical, CalendarDays } from 'lucide-react';

interface Props {
  data: AppState;
  onRefresh: () => void;
  onGenerate: () => void;
}

export const DataManager: React.FC<Props> = ({ data, onRefresh, onGenerate }) => {
  const [activeTab, setActiveTab] = useState<'courses' | 'constraints' | 'snapshots' | 'departments' | 'settings'>('courses');
  
  // Session Settings
  const [sessionName, setSessionName] = useState(data.activeSession);
  const [currentSemester, setCurrentSemester] = useState(data.activeSemester);

  // Add Course State
  const [newCourse, setNewCourse] = useState<Partial<Course>>({
    code: '',
    title: '',
    level: '100',
    semester: '1',
    departments: ['CS'],
    lecturerId: data.lecturers[0]?.id || '',
    durationHours: 1,
    type: 'LECTURE_HALL'
  });

  // Edit Course State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  
  // Edit Lecturer State
  const [editingLecturer, setEditingLecturer] = useState<Lecturer | null>(null);
  const [lecturerNameEdit, setLecturerNameEdit] = useState('');
  
  // Department State
  const [newDeptName, setNewDeptName] = useState('');
  
  const [csvInput, setCsvInput] = useState('');
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [gaConfig, setGaConfig] = useState<GaConfig>(data.gaConfig);
  const [showConfig, setShowConfig] = useState(false);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [newSnapshotName, setNewSnapshotName] = useState('');
  
  // Constraint Management
  const [selectedRoomId, setSelectedRoomId] = useState<string>(data.rooms[0]?.id || '');
  const [selectedLecturerId, setSelectedLecturerId] = useState<string>(data.lecturers[0]?.id || '');

  useEffect(() => {
      loadSnapshots();
  }, []);

  const loadSnapshots = async () => {
      const s = await db.getSnapshots();
      setSnapshots(s);
  };

  const handleCreateSnapshot = async () => {
      if (!newSnapshotName) return;
      await db.createSnapshot(newSnapshotName);
      setNewSnapshotName('');
      loadSnapshots();
  };

  const handleLoadSnapshot = async (id: string) => {
      if (window.confirm('Loading a snapshot will overwrite current data. Continue?')) {
          await db.loadSnapshot(id);
          onRefresh();
      }
  };

  const handleDeleteSnapshot = async (id: string) => {
      await db.deleteSnapshot(id);
      loadSnapshots();
  };
  
  const handleSaveSessionSettings = async () => {
      await db.updateSessionSettings(sessionName, currentSemester);
      onRefresh();
      alert("Session settings updated. Student views will now default to this semester.");
  };

  const validateCourse = (course: Partial<Course>, isEdit: boolean = false): string | null => {
      // Required Fields
      if (!course.code || !course.title || !course.lecturerId) {
          return "All fields (Code, Title, Lecturer) are required.";
      }

      // Unique Code Check
      const existingCode = data.courses.find(c => c.code.toLowerCase() === course.code?.toLowerCase());
      if (existingCode) {
          // If we are editing, it's okay if the code matches the OWN course id
          if (!isEdit || (isEdit && existingCode.id !== course.id)) {
             return `Course code '${course.code}' already exists.`;
          }
      }

      // Duration Check
      if (course.durationHours && (course.durationHours < 1 || course.durationHours > 3)) {
          return "Duration must be between 1 and 3 hours.";
      }

      // Departments Check
      if (course.departments) {
          const invalidDept = course.departments.find(d => !data.definedDepartments.includes(d));
          if (invalidDept) {
              return `Invalid department: ${invalidDept}. Please add it first.`;
          }
          if (course.departments.length === 0) {
              return "At least one department is required.";
          }
      }

      return null;
  };

  const handleAddCourse = async () => {
    setErrorMsg(null);
    const error = validateCourse(newCourse);
    if (error) {
        setErrorMsg(error);
        return;
    }
    
    const course: Course = {
      id: `c_${Date.now()}`,
      code: newCourse.code!,
      title: newCourse.title!,
      level: newCourse.level || '100',
      semester: newCourse.semester || '1',
      departments: newCourse.departments || ['CS'],
      lecturerId: newCourse.lecturerId!,
      durationHours: newCourse.durationHours || 1,
      type: newCourse.type || 'LECTURE_HALL'
    };
    
    await db.addCourse(course);
    setNewCourse({
        code: '',
        title: '',
        level: '100',
        semester: '1',
        departments: ['CS'],
        lecturerId: data.lecturers[0]?.id || '',
        durationHours: 1,
        type: 'LECTURE_HALL'
    });
    onRefresh();
  };

  const handleUpdateCourse = async () => {
      if (!editingCourse) return;
      setErrorMsg(null);

      const error = validateCourse(editingCourse, true);
      if (error) {
          setErrorMsg(error);
          return;
      }

      await db.updateCourse(editingCourse);
      setEditingCourse(null);
      onRefresh();
  };

  const handleBulkUpload = async () => {
      setErrorMsg(null);
      // Format: ID (Optional), Code, Title, Level, Semester, Dept, LecturerID, Duration
      const lines = csvInput.trim().split('\n');
      const courses: Course[] = [];
      let hasError = false;
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;

        const parts = line.split(',');
        
        // Case 1: Edit/Upsert (8 parts, first is ID)
        if (parts.length === 8) {
            courses.push({
                id: parts[0].trim(),
                code: parts[1].trim(),
                title: parts[2].trim(),
                level: parts[3].trim(),
                semester: parts[4].trim(),
                departments: parts[5].trim().split('|'),
                lecturerId: parts[6].trim(),
                durationHours: parseInt(parts[7].trim()),
                type: 'LECTURE_HALL' // Default for now
            });
        } 
        // Case 2: New (7 parts, generate ID)
        else if (parts.length === 7) {
            courses.push({
                id: `cb_${Date.now()}_${i}`,
                code: parts[0].trim(),
                title: parts[1].trim(),
                level: parts[2].trim(),
                semester: parts[3].trim(),
                departments: parts[4].trim().split('|'), 
                lecturerId: parts[5].trim(),
                durationHours: parseInt(parts[6].trim()),
                type: 'LECTURE_HALL' // Default for now
            });
        } else {
            setErrorMsg(`Line ${i+1} invalid format. Use 7 cols (new) or 8 cols (edit).`);
            hasError = true;
            break;
        }
      }
      
      if (!hasError && courses.length > 0) {
          // Validate all parsed courses
          for (const c of courses) {
              const err = validateCourse(c, true); 
              if (err) {
                  setErrorMsg(`Bulk Error for ${c.code}: ${err}`);
                  return;
              }
          }

          await db.addCoursesBulk(courses);
          setCsvInput('');
          setIsBulkMode(false);
          onRefresh();
      }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this course?")) {
        await db.deleteCourse(id);
        onRefresh();
    }
  };

  const handleSaveConfig = async () => {
    await db.updateGaConfig(gaConfig);
    onRefresh();
    setShowConfig(false);
  };

  const toggleRoomUnavailability = async (room: Room, slotId: string) => {
      const currentUnavailable = room.unavailableSlotIds || [];
      const newUnavailable = currentUnavailable.includes(slotId)
        ? currentUnavailable.filter(id => id !== slotId)
        : [...currentUnavailable, slotId];
      
      const updatedRoom = { ...room, unavailableSlotIds: newUnavailable };
      await db.updateRoom(updatedRoom);
      onRefresh(); 
  };

  const toggleLecturerUnavailability = async (lecturer: Lecturer, slotId: string) => {
      const currentUnavailable = lecturer.unavailableSlotIds || [];
      const newUnavailable = currentUnavailable.includes(slotId)
        ? currentUnavailable.filter(id => id !== slotId)
        : [...currentUnavailable, slotId];
      
      const updatedLecturer = { ...lecturer, unavailableSlotIds: newUnavailable };
      await db.updateLecturer(updatedLecturer);
      onRefresh();
  };

  const handleEditLecturerClick = (l: Lecturer) => {
      setEditingLecturer(l);
      setLecturerNameEdit(l.name);
  };

  const saveLecturerName = async () => {
      if (editingLecturer && lecturerNameEdit.trim()) {
          await db.updateLecturer({ ...editingLecturer, name: lecturerNameEdit.trim() });
          setEditingLecturer(null);
          onRefresh();
      }
  };

  const handleAddDepartment = async () => {
      if (newDeptName.trim()) {
          await db.addDepartment(newDeptName.trim().toUpperCase());
          setNewDeptName('');
          onRefresh();
      }
  };

  const handleRemoveDepartment = async (name: string) => {
      if (confirm(`Remove department ${name}? This may affect existing courses.`)) {
          await db.removeDepartment(name);
          onRefresh();
      }
  };

  const toggleDeptSelection = (dept: string, isEditing: boolean = false) => {
      if (isEditing && editingCourse) {
        const current = editingCourse.departments || [];
        if (current.includes(dept)) {
            setEditingCourse({...editingCourse, departments: current.filter(d => d !== dept)});
        } else {
            setEditingCourse({...editingCourse, departments: [...current, dept]});
        }
      } else {
        const current = newCourse.departments || [];
        if (current.includes(dept)) {
            setNewCourse({...newCourse, departments: current.filter(d => d !== dept)});
        } else {
            setNewCourse({...newCourse, departments: [...current, dept]});
        }
      }
  };

  const getDaySlots = (day: string) => data.timeSlots.filter(s => s.day === day);
  const days: string[] = Array.from(new Set(data.timeSlots.map(s => s.day)));

  const selectedRoom = data.rooms.find(r => r.id === selectedRoomId);
  const selectedLecturer = data.lecturers.find(l => l.id === selectedLecturerId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Control Panel */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 relative overflow-hidden group shadow-sm bg-white">
        <div className="absolute top-0 right-0 p-32 bg-indigo-50/50 blur-[80px] rounded-full -mr-16 -mt-16 pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
            <div>
                <h2 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-2">
                    <Cpu className="text-indigo-600" />
                    Generator Node
                </h2>
                <p className="text-slate-500 text-sm mt-1 max-w-lg">
                    Initialize the genetic algorithm protocol to solve for the optimal schedule configuration.
                </p>
            </div>
            
            <div className="w-full md:w-auto flex flex-col md:flex-row gap-3">
                <button
                    onClick={() => setShowConfig(!showConfig)}
                    className="flex items-center justify-center space-x-2 bg-white hover:bg-slate-50 text-slate-600 px-4 py-4 rounded-xl font-bold transition-all border border-slate-200 shadow-sm"
                >
                    <Settings size={20} />
                    <span className="hidden md:inline">Parameters</span>
                </button>

                {data.isGenerating ? (
                    <div className="w-full md:w-72 bg-white p-4 rounded-xl border border-slate-200 shadow-lg">
                         <div className="flex justify-between text-xs mb-2 font-mono text-indigo-600">
                            <span className="flex items-center gap-2"><Activity size={12} className="animate-spin" /> Computing...</span>
                            <span>{Math.round(data.generationProgress)}%</span>
                         </div>
                         <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div 
                                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 h-2 rounded-full transition-all duration-300 animate-pulse" 
                                style={{ width: `${data.generationProgress}%` }}
                            ></div>
                         </div>
                    </div>
                ) : (
                    <button
                        onClick={onGenerate}
                        className="w-full md:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-indigo-200"
                    >
                        <Play size={20} fill="currentColor" />
                        <span>Run Simulation</span>
                    </button>
                )}
            </div>
        </div>
        
        {/* GA Config Drawer */}
        {showConfig && (
            <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-4 animate-in slide-in-from-top-2">
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase">Population Size</label>
                    <input 
                        type="number" 
                        value={gaConfig.populationSize}
                        onChange={(e) => setGaConfig({...gaConfig, populationSize: parseInt(e.target.value)})}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    />
                </div>
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase">Mutation Rate</label>
                    <input 
                        type="number" 
                        step="0.01"
                        value={gaConfig.mutationRate}
                        onChange={(e) => setGaConfig({...gaConfig, mutationRate: parseFloat(e.target.value)})}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    />
                </div>
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase">Elitism Count</label>
                    <input 
                        type="number" 
                        value={gaConfig.elitismCount}
                        onChange={(e) => setGaConfig({...gaConfig, elitismCount: parseInt(e.target.value)})}
                        className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    />
                </div>
                <div className="flex items-end">
                    <button 
                        onClick={handleSaveConfig}
                        className="w-full px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-bold hover:bg-slate-900 transition-colors"
                    >
                        Save Configuration
                    </button>
                </div>
            </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-xl w-fit flex-wrap">
        {[
            { id: 'courses', label: 'Courses', icon: Monitor },
            { id: 'departments', label: 'Departments', icon: Building },
            { id: 'constraints', label: 'Constraints', icon: Ban },
            { id: 'settings', label: 'Session & Settings', icon: CalendarDays },
            { id: 'snapshots', label: 'Snapshots', icon: Archive }
        ].map((tab) => (
            <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activeTab === tab.id 
                    ? 'bg-white text-indigo-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
            >
                <tab.icon size={16} />
                <span>{tab.label}</span>
            </button>
        ))}
      </div>

      {/* Settings Tab (Session Management) */}
      {activeTab === 'settings' && (
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
              <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <CalendarDays size={20} className="text-indigo-600"/> Academic Session Management
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl">
                  <div>
                      <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Current Academic Session</label>
                      <input 
                          type="text" 
                          value={sessionName}
                          onChange={(e) => setSessionName(e.target.value)}
                          placeholder="e.g. 2024/2025"
                          className="w-full px-4 py-3 border border-slate-200 rounded-xl"
                      />
                      <p className="text-xs text-slate-400 mt-1">Displayed on printed timetables.</p>
                  </div>
                  <div>
                      <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Active Semester</label>
                      <select 
                          value={currentSemester}
                          onChange={(e) => setCurrentSemester(e.target.value)}
                          className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-white"
                      >
                          <option value="1">First Semester</option>
                          <option value="2">Second Semester</option>
                      </select>
                      <p className="text-xs text-slate-400 mt-1">Default view for students.</p>
                  </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100">
                  <button 
                    onClick={handleSaveSessionSettings}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md"
                  >
                      Save Global Settings
                  </button>
              </div>
          </div>
      )}

      {/* Departments Tab */}
      {activeTab === 'departments' && (
           <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
                <div className="max-w-xl">
                    <h3 className="font-bold text-slate-800 mb-4">Manage Departments</h3>
                    <div className="flex gap-2 mb-6">
                        <input 
                            type="text" 
                            value={newDeptName}
                            onChange={(e) => setNewDeptName(e.target.value)}
                            placeholder="New Department Code (e.g. BIO)"
                            className="flex-1 px-4 py-2 border border-slate-200 rounded-xl"
                        />
                        <button onClick={handleAddDepartment} className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold">Add</button>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {data.definedDepartments.map(dept => (
                            <div key={dept} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                <span className="font-bold text-slate-700">{dept}</span>
                                <button onClick={() => handleRemoveDepartment(dept)} className="text-red-400 hover:text-red-600">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
           </div>
      )}

      {/* Courses Tab */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Form & Bulk */}
            <div className="space-y-6">
                
                {/* Error Banner */}
                {errorMsg && (
                    <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-start gap-2">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {/* Single Add Form */}
                <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800">Add Single Course</h3>
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <Plus size={18} />
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Course Code</label>
                                <input 
                                    type="text" 
                                    value={newCourse.code}
                                    onChange={(e) => setNewCourse({...newCourse, code: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                    placeholder="e.g. CS101"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Level</label>
                                <select 
                                    value={newCourse.level}
                                    onChange={(e) => setNewCourse({...newCourse, level: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Semester</label>
                                <select 
                                    value={newCourse.semester}
                                    onChange={(e) => setNewCourse({...newCourse, semester: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    <option value="1">First</option>
                                    <option value="2">Second</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Type</label>
                                <select 
                                    value={newCourse.type}
                                    onChange={(e) => setNewCourse({...newCourse, type: e.target.value as any})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    <option value="LECTURE_HALL">Lecture</option>
                                    <option value="LAB">Practical (Lab)</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Title</label>
                            <input 
                                type="text" 
                                value={newCourse.title}
                                onChange={(e) => setNewCourse({...newCourse, title: e.target.value})}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="Course Title"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Departments</label>
                            <div className="flex flex-wrap gap-2">
                                {data.definedDepartments.map(d => (
                                    <button
                                        key={d}
                                        onClick={() => toggleDeptSelection(d)}
                                        className={`px-2 py-1 rounded text-xs font-bold border ${
                                            newCourse.departments?.includes(d)
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Lecturer</label>
                                <select 
                                    value={newCourse.lecturerId}
                                    onChange={(e) => setNewCourse({...newCourse, lecturerId: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    {data.lecturers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Duration (Hrs)</label>
                                <input 
                                    type="number"
                                    min="1"
                                    max="3"
                                    value={newCourse.durationHours}
                                    onChange={(e) => setNewCourse({...newCourse, durationHours: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                />
                            </div>
                        </div>

                        <button 
                            onClick={handleAddCourse}
                            className="w-full py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
                        >
                            Add Course
                        </button>
                    </div>
                </div>

                {/* Bulk Upload / Edit */}
                <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-bold text-slate-800">Bulk Operations</h3>
                        <button 
                            onClick={() => setIsBulkMode(!isBulkMode)}
                            className={`p-2 rounded-lg transition-colors ${isBulkMode ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}
                        >
                            <Upload size={18} />
                        </button>
                    </div>
                    
                    {isBulkMode && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                            <p className="text-xs text-slate-500">
                                <b>Format:</b> ID (for edit), Code, Title, Level, Semester, Dept, LecturerID, Duration
                            </p>
                            <textarea 
                                value={csvInput}
                                onChange={(e) => setCsvInput(e.target.value)}
                                className="w-full h-32 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:ring-2 focus:ring-indigo-500 outline-none"
                                placeholder="e.g. CS101, Intro, 100, 1, CS, l1, 2"
                            />
                            <button 
                                onClick={handleBulkUpload}
                                className="w-full py-2 bg-indigo-600 text-white font-bold rounded-lg text-sm hover:bg-indigo-700"
                            >
                                Process Data
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Right Column: Course List */}
            <div className="lg:col-span-2">
                <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white h-full">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-800">Existing Courses</h3>
                        <div className="text-sm text-slate-400">{data.courses.length} courses registered</div>
                    </div>
                    
                    <div className="overflow-y-auto max-h-[800px] space-y-3 pr-2 custom-scrollbar">
                        {data.courses.map(course => (
                            <div key={course.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100 hover:border-slate-300 transition-all group">
                                <div className="flex items-center space-x-4">
                                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold text-sm ${course.type === 'LAB' ? 'bg-purple-100 text-purple-700' : 'bg-white border border-slate-200 text-slate-600'}`}>
                                        {course.code.substring(0, 4)}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-800">{course.title}</h4>
                                        <div className="flex items-center space-x-2 text-xs text-slate-500 mt-1">
                                            <span className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide">{course.code}</span>
                                            <span>•</span>
                                            <span>Lvl {course.level}</span>
                                            <span>•</span>
                                            <span>Sem {course.semester}</span>
                                            <span>•</span>
                                            <span>{course.durationHours}h</span>
                                            <span>•</span>
                                            <span className="font-mono">{data.lecturers.find(l => l.id === course.lecturerId)?.name}</span>
                                            {course.type === 'LAB' && <span className="text-purple-600 font-bold flex items-center gap-1"><FlaskConical size={10} /> Practical</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => setEditingCourse(course)}
                                        className="p-2 bg-white text-indigo-600 rounded-lg hover:bg-indigo-50 border border-slate-200"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(course.id)}
                                        className="p-2 bg-white text-rose-500 rounded-lg hover:bg-rose-50 border border-slate-200"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Constraints Tab */}
      {activeTab === 'constraints' && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               {/* Room Constraints */}
               <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
                   <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                       <Ban size={20} className="text-rose-500"/> Room Availability
                   </h3>
                   <div className="mb-4">
                       <select 
                           value={selectedRoomId}
                           onChange={(e) => setSelectedRoomId(e.target.value)}
                           className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                       >
                           {data.rooms.map(r => <option key={r.id} value={r.id}>{r.name} ({r.type})</option>)}
                       </select>
                   </div>
                   
                   {selectedRoom && (
                       <div className="grid grid-cols-5 gap-2">
                           {days.map(day => (
                               <div key={day} className="space-y-1">
                                   <div className="text-xs font-bold text-center text-slate-400 mb-2">{day}</div>
                                   {getDaySlots(day).map(slot => {
                                       const isUnavailable = selectedRoom.unavailableSlotIds?.includes(slot.id);
                                       return (
                                           <button
                                               key={slot.id}
                                               onClick={() => toggleRoomUnavailability(selectedRoom, slot.id)}
                                               className={`w-full py-1 text-[10px] rounded font-medium border transition-colors ${
                                                   isUnavailable 
                                                   ? 'bg-rose-100 border-rose-200 text-rose-700' 
                                                   : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                                               }`}
                                           >
                                               {slot.startTime}
                                           </button>
                                       )
                                   })}
                               </div>
                           ))}
                       </div>
                   )}
               </div>

               {/* Lecturer Constraints */}
               <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
                   <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                       <UserIcon size={20} className="text-indigo-500"/> Lecturer Availability
                   </h3>
                   <div className="mb-4">
                       <select 
                           value={selectedLecturerId}
                           onChange={(e) => setSelectedLecturerId(e.target.value)}
                           className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                       >
                           {data.lecturers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                       </select>
                   </div>

                   {selectedLecturer && (
                       <div className="grid grid-cols-5 gap-2">
                           {days.map(day => (
                               <div key={day} className="space-y-1">
                                   <div className="text-xs font-bold text-center text-slate-400 mb-2">{day}</div>
                                   {getDaySlots(day).map(slot => {
                                       const isUnavailable = selectedLecturer.unavailableSlotIds?.includes(slot.id);
                                       return (
                                           <button
                                               key={slot.id}
                                               onClick={() => toggleLecturerUnavailability(selectedLecturer, slot.id)}
                                               className={`w-full py-1 text-[10px] rounded font-medium border transition-colors ${
                                                   isUnavailable 
                                                   ? 'bg-rose-100 border-rose-200 text-rose-700' 
                                                   : 'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                                               }`}
                                           >
                                               {slot.startTime}
                                           </button>
                                       )
                                   })}
                               </div>
                           ))}
                       </div>
                   )}

                    <div className="mt-8 border-t border-slate-100 pt-4">
                        <h4 className="text-sm font-bold text-slate-700 mb-2">Manage Lecturers</h4>
                        <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                            {data.lecturers.map(l => (
                                <div key={l.id} className="flex items-center justify-between text-sm p-2 bg-slate-50 rounded-lg">
                                    <span>{l.name}</span>
                                    <button onClick={() => handleEditLecturerClick(l)} className="text-indigo-600 p-1 hover:bg-indigo-50 rounded">
                                        <Pencil size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
               </div>
           </div>
      )}

      {/* Snapshots Tab */}
      {activeTab === 'snapshots' && (
          <div className="glass-panel p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="flex gap-4 mb-6">
                  <input 
                      type="text" 
                      value={newSnapshotName}
                      onChange={(e) => setNewSnapshotName(e.target.value)}
                      placeholder="Snapshot Name (e.g. Fall 2024 Final)"
                      className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button 
                      onClick={handleCreateSnapshot}
                      className="bg-indigo-600 text-white px-6 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
                  >
                      Save State
                  </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {snapshots.map(snap => (
                      <div key={snap.id} className="p-4 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all bg-slate-50">
                          <div className="flex justify-between items-start mb-2">
                              <span className="font-bold text-slate-800">{snap.name}</span>
                              <button onClick={() => handleDeleteSnapshot(snap.id)} className="text-slate-400 hover:text-rose-500">
                                  <Trash2 size={16} />
                              </button>
                          </div>
                          <p className="text-xs text-slate-500 mb-4">{new Date(snap.timestamp).toLocaleString()}</p>
                          <button 
                              onClick={() => handleLoadSnapshot(snap.id)}
                              className="w-full py-2 bg-white border border-slate-200 text-slate-600 rounded-lg text-sm font-bold hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                          >
                              Restore
                          </button>
                      </div>
                  ))}
              </div>
          </div>
      )}
      
       {/* Edit Course Modal */}
       {editingCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 border border-slate-100 animate-in zoom-in-95 duration-200">
                  <div className="flex justify-between items-start mb-6">
                      <h3 className="text-xl font-bold font-display text-slate-900">Edit Course</h3>
                      <button onClick={() => setEditingCourse(null)} className="p-1 rounded-full hover:bg-slate-100 text-slate-400">
                          <X size={20} />
                      </button>
                  </div>
                  
                  {errorMsg && (
                    <div className="mb-4 p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100">
                        {errorMsg}
                    </div>
                  )}

                  <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Course Code</label>
                                <input 
                                    type="text" 
                                    value={editingCourse.code}
                                    onChange={(e) => setEditingCourse({...editingCourse, code: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Level</label>
                                <select 
                                    value={editingCourse.level}
                                    onChange={(e) => setEditingCourse({...editingCourse, level: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                        </div>

                         <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Semester</label>
                                <select 
                                    value={editingCourse.semester}
                                    onChange={(e) => setEditingCourse({...editingCourse, semester: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    <option value="1">First</option>
                                    <option value="2">Second</option>
                                </select>
                             </div>
                             <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Type</label>
                                <select 
                                    value={editingCourse.type}
                                    onChange={(e) => setEditingCourse({...editingCourse, type: e.target.value as any})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    <option value="LECTURE_HALL">Lecture</option>
                                    <option value="LAB">Practical (Lab)</option>
                                </select>
                             </div>
                         </div>

                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Title</label>
                            <input 
                                type="text" 
                                value={editingCourse.title}
                                onChange={(e) => setEditingCourse({...editingCourse, title: e.target.value})}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                            />
                        </div>

                         <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Departments</label>
                            <div className="flex flex-wrap gap-2">
                                {data.definedDepartments.map(d => (
                                    <button
                                        key={d}
                                        onClick={() => toggleDeptSelection(d, true)}
                                        className={`px-2 py-1 rounded text-xs font-bold border ${
                                            editingCourse.departments?.includes(d)
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>

                         <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Lecturer</label>
                                <select 
                                    value={editingCourse.lecturerId}
                                    onChange={(e) => setEditingCourse({...editingCourse, lecturerId: e.target.value})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                >
                                    {data.lecturers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Duration</label>
                                <input 
                                    type="number"
                                    min="1"
                                    max="3"
                                    value={editingCourse.durationHours}
                                    onChange={(e) => setEditingCourse({...editingCourse, durationHours: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                />
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                             <button onClick={() => setEditingCourse(null)} className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors">
                                Cancel
                            </button>
                            <button onClick={handleUpdateCourse} className="flex-1 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg">
                                Save Changes
                            </button>
                        </div>
                  </div>
              </div>
          </div>
      )}

      {/* Edit Lecturer Name Modal */}
      {editingLecturer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-in zoom-in-95">
                   <h3 className="font-bold text-slate-800 mb-4">Edit Lecturer Name</h3>
                   <input 
                      type="text" 
                      value={lecturerNameEdit}
                      onChange={(e) => setLecturerNameEdit(e.target.value)}
                      className="w-full px-4 py-2 border border-slate-200 rounded-xl mb-4"
                   />
                   <div className="flex gap-2">
                       <button onClick={() => setEditingLecturer(null)} className="flex-1 py-2 bg-slate-100 rounded-lg font-bold text-slate-600">Cancel</button>
                       <button onClick={saveLecturerName} className="flex-1 py-2 bg-indigo-600 rounded-lg font-bold text-white">Save</button>
                   </div>
              </div>
          </div>
      )}

    </div>
  );
};
