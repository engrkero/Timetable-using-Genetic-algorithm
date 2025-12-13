
import React, { useMemo, useState, useEffect } from 'react';
import { AppState, User, UserRole, Conflict } from '../types';
import { COLOR_MAP, LEVELS } from '../constants';
import { Filter, Clock, Calendar as CalendarIcon, AlertCircle, CheckCircle2, Download, AlertTriangle, AlertOctagon, UserX, Ban, Printer, X, GraduationCap, MapPin, User as UserIcon, FlaskConical, Hexagon } from 'lucide-react';

interface Props {
  data: AppState;
  user: User;
}

export const TimetableView: React.FC<Props> = ({ data, user }) => {
  const [filterLevel, setFilterLevel] = useState<string>('All');
  const [filterLecturer, setFilterLecturer] = useState<string>('All');
  const [filterDept, setFilterDept] = useState<string>('All');
  const [filterSemester, setFilterSemester] = useState<string>(data.activeSemester || '1');
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);

  // Auto-set semester based on global settings changes
  useEffect(() => {
    if (data.activeSemester) {
        setFilterSemester(data.activeSemester);
    }
  }, [data.activeSemester]);

  const { generatedSchedule, courses, rooms, timeSlots, lecturers } = data;

  const gridData = useMemo(() => {
    if (!generatedSchedule) return null;

    const grid: Record<string, Record<string, any[]>> = {};

    timeSlots.forEach(slot => {
        if (!grid[slot.day]) grid[slot.day] = {};
        grid[slot.day][slot.startTime] = [];
    });

    generatedSchedule.genes.forEach((gene, index) => {
      const session = gene.classSessionId; 
      const courseId = session.split('_')[0];
      const course = courses.find(c => c.id === courseId);
      const room = rooms.find(r => r.id === gene.roomId);
      const slot = timeSlots.find(t => t.id === gene.timeSlotId);
      const lecturer = lecturers.find(l => l.id === course?.lecturerId);

      const geneConflicts = generatedSchedule.conflictDetails.filter(c => c.classSessionId === session);

      if (course && room && slot && lecturer) {
        const matchesLevel = filterLevel === 'All' || course.level === filterLevel;
        const matchesLecturer = filterLecturer === 'All' || lecturer.id === filterLecturer;
        const matchesDept = filterDept === 'All' || course.departments.includes(filterDept);
        const matchesSemester = filterSemester === 'All' || course.semester === filterSemester;
        
        const roleConstraint = 
            user.role === UserRole.STUDENT ? true : 
            user.role === UserRole.LECTURER ? lecturer.id === user.id || user.id === 'user-1' : 
            true;

        if (matchesLevel && matchesLecturer && matchesDept && matchesSemester && roleConstraint) {
             if (!grid[slot.day]) grid[slot.day] = {};
             if (!grid[slot.day][slot.startTime]) grid[slot.day][slot.startTime] = [];
             grid[slot.day][slot.startTime].push({ course, room, lecturer, geneConflicts, slot });
        }
      }
    });

    return grid;
  }, [generatedSchedule, courses, rooms, timeSlots, lecturers, filterLevel, filterLecturer, filterDept, filterSemester, user]);

  const handleExportCSV = () => {
    if (!generatedSchedule || !gridData) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    
    csvContent += "Time," + days.join(",") + "\n";

    const uniqueStartTimes = Array.from(new Set(timeSlots.map(t => t.startTime))).sort();

    uniqueStartTimes.forEach(time => {
        let row = `${time}`;
        days.forEach(day => {
            const classes = gridData[day]?.[time] || [];
            if (classes.length === 0) {
                row += ",";
            } else {
                const cellContent = classes.map((c: any) => `${c.course.code} (${c.room.name})`).join(" | ");
                row += `,"${cellContent}"`;
            }
        });
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "timetable_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const getSeverityStyle = (conflicts: Conflict[]) => {
      const high = conflicts.some(c => c.severity === 'HIGH');
      const medium = conflicts.some(c => c.severity === 'MEDIUM');
      if (high) return "ring-2 ring-red-500 ring-offset-1";
      if (medium) return "ring-2 ring-amber-500 ring-offset-1";
      return "";
  };

  if (!generatedSchedule) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500 glass-panel rounded-2xl border border-slate-200 p-8 text-center animate-in fade-in zoom-in duration-500">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
            <CalendarIcon className="w-10 h-10 text-slate-400" />
        </div>
        <p className="text-xl font-display font-medium text-slate-700">No timetable generated yet.</p>
        <p className="mt-2 text-sm text-slate-400 max-w-sm">The blockchain of schedules is empty. {user.role === UserRole.ADMIN ? 'Head to "Manage Data" to mint a new schedule.' : 'Waiting for admin to generate.'}</p>
      </div>
    );
  }

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const uniqueStartTimes = Array.from(new Set(timeSlots.map(t => t.startTime))).sort();

  return (
    <div className="space-y-6 animate-in fade-in duration-500 slide-in-from-bottom-4">
      
      {/* Course Details Modal */}
      {selectedCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 print-hide" onClick={() => setSelectedCourse(null)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-100 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                  <div className="flex justify-between items-start mb-6">
                      <div>
                          <h3 className="text-2xl font-bold font-display text-slate-900">{selectedCourse.course.code}</h3>
                          <p className="text-slate-500">{selectedCourse.course.title}</p>
                      </div>
                      <button onClick={() => setSelectedCourse(null)} className="p-1 rounded-full hover:bg-slate-100 text-slate-400">
                          <X size={20} />
                      </button>
                  </div>
                  
                  <div className="space-y-4">
                      <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <UserIcon className="text-indigo-500" />
                          <div>
                              <p className="text-xs text-slate-400 font-bold uppercase">Lecturer</p>
                              <p className="font-medium text-slate-800">{selectedCourse.lecturer.name}</p>
                          </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <MapPin className="text-emerald-500" />
                          <div>
                              <p className="text-xs text-slate-400 font-bold uppercase">Location</p>
                              <p className="font-medium text-slate-800">{selectedCourse.room.name} <span className="text-xs text-slate-400">({selectedCourse.room.type})</span></p>
                          </div>
                      </div>
                      <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                          <Clock className="text-purple-500" />
                          <div>
                              <p className="text-xs text-slate-400 font-bold uppercase">Time</p>
                              <p className="font-medium text-slate-800">{selectedCourse.slot.day} {selectedCourse.slot.startTime} - {selectedCourse.slot.endTime}</p>
                          </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <p className="text-xs text-slate-400 font-bold uppercase mb-1">Level / Sem</p>
                            <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-sm font-bold">{selectedCourse.course.level} / S{selectedCourse.course.semester}</span>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <p className="text-xs text-slate-400 font-bold uppercase mb-1">Departments</p>
                            <div className="flex gap-1 flex-wrap">
                                {selectedCourse.course.departments.map((d: string) => (
                                    <span key={d} className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold">{d}</span>
                                ))}
                            </div>
                        </div>
                      </div>

                      {selectedCourse.geneConflicts.length > 0 && (
                          <div className="mt-4 p-4 bg-red-50 border border-red-100 rounded-xl">
                              <h4 className="text-red-700 font-bold text-sm flex items-center gap-2 mb-2">
                                  <AlertTriangle size={16} /> Conflicts Detected
                              </h4>
                              <ul className="space-y-2">
                                  {selectedCourse.geneConflicts.map((c: any, i: number) => (
                                      <li key={i} className="text-xs text-red-600 flex items-start gap-2">
                                          <div className="w-1 h-1 rounded-full bg-red-500 mt-1.5"></div>
                                          {c.description}
                                      </li>
                                  ))}
                              </ul>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Print Only Header */}
      <div className="hidden print-block text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
              <Hexagon size={30} className="text-indigo-600"/>
              <h1 className="text-2xl font-bold text-slate-900">University Lecture Timetable</h1>
          </div>
          <p className="text-sm font-medium text-slate-600 uppercase tracking-widest mb-1">Session {data.activeSession} • Semester {filterSemester}</p>
          <div className="flex justify-center gap-4 text-xs font-bold text-slate-500">
              <span className="bg-slate-100 px-2 py-1 rounded">Dept: {filterDept}</span>
              <span className="bg-slate-100 px-2 py-1 rounded">Level: {filterLevel}</span>
          </div>
      </div>

      {/* Filters Bar - Hidden when printing */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between border border-slate-200 no-print filters-bar">
        <div className="flex flex-wrap gap-4 w-full md:w-auto">
            <div className="flex items-center text-indigo-600 mr-2 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100">
                <Filter size={16} className="mr-2" />
                <span className="font-semibold text-xs uppercase tracking-wider">Filters</span>
            </div>
            
            <div className="relative group">
                <select 
                    className="appearance-none bg-white border border-slate-300 hover:border-indigo-500 rounded-xl text-sm pl-4 pr-10 py-2 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 transition-colors w-full md:w-32 cursor-pointer shadow-sm"
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                >
                    <option value="All">All Depts</option>
                    {data.definedDepartments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>

            <div className="relative group">
                <select 
                    className="appearance-none bg-white border border-slate-300 hover:border-indigo-500 rounded-xl text-sm pl-4 pr-10 py-2 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 transition-colors w-full md:w-32 cursor-pointer shadow-sm"
                    value={filterLevel}
                    onChange={(e) => setFilterLevel(e.target.value)}
                >
                    <option value="All">All Levels</option>
                    {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
                </select>
            </div>

             <div className="relative group">
                <select 
                    className="appearance-none bg-white border border-slate-300 hover:border-indigo-500 rounded-xl text-sm pl-4 pr-10 py-2 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 transition-colors w-full md:w-32 cursor-pointer shadow-sm"
                    value={filterSemester}
                    onChange={(e) => setFilterSemester(e.target.value)}
                >
                    <option value="All">All Semesters</option>
                    <option value="1">First Semester</option>
                    <option value="2">Second Semester</option>
                </select>
            </div>

            <div className="relative group">
                <select 
                    className="appearance-none bg-white border border-slate-300 hover:border-indigo-500 rounded-xl text-sm pl-4 pr-10 py-2 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 transition-colors w-full md:w-40 cursor-pointer shadow-sm"
                    value={filterLecturer}
                    onChange={(e) => setFilterLecturer(e.target.value)}
                >
                    <option value="All">All Lecturers</option>
                    {lecturers.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
            </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 border-slate-200 pt-3 md:pt-0">
            <button 
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors shadow-sm"
                title="Print Timetable"
            >
                <Printer size={14} />
                <span className="text-xs font-bold uppercase">Print / PDF</span>
            </button>
            <button 
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors shadow-sm"
                title="Download CSV"
            >
                <Download size={14} />
                <span className="text-xs font-bold uppercase">Export</span>
            </button>
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border shadow-sm ${generatedSchedule.conflicts > 0 ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-emerald-50 border-emerald-200 text-emerald-600'}`}>
                {generatedSchedule.conflicts > 0 ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                <span className="text-sm font-bold">{generatedSchedule.conflicts} Conflicts</span>
            </div>
        </div>
      </div>
      
      {/* Conflict List (Visible only to Admin/Lecturer if conflicts exist) */}
      {generatedSchedule.conflicts > 0 && user.role !== UserRole.STUDENT && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 animate-in fade-in slide-in-from-top-2 no-print shadow-sm">
              <h4 className="text-red-700 font-bold text-sm flex items-center gap-2 mb-2">
                  <AlertTriangle size={16} /> Detected Scheduling Issues
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {generatedSchedule.conflictDetails.slice(0, 9).map((c, idx) => (
                      <div key={idx} className={`flex items-start gap-2 text-xs p-2 rounded border ${
                          c.severity === 'HIGH' ? 'bg-red-100 border-red-200 text-red-800 font-medium' : 
                          'bg-orange-50 border-orange-100 text-orange-800'
                      }`}>
                          <div className="mt-0.5">{c.severity === 'HIGH' ? <AlertOctagon size={12}/> : <AlertCircle size={12} />}</div>
                          <span>{c.description}</span>
                      </div>
                  ))}
              </div>
              {generatedSchedule.conflictDetails.length > 9 && (
                    <p className="text-xs text-red-500 font-mono italic mt-2 text-center">...and {generatedSchedule.conflictDetails.length - 9} more issues.</p>
              )}
          </div>
      )}

      {/* Responsive Grid Wrapper */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200 shadow-sm print-border-none">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[800px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 print-header-bg">
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-24 sticky left-0 z-10 bg-slate-50 border-r border-slate-200 print-bg-white">
                    <div className="flex items-center gap-2">
                        <Clock size={14} /> Time
                    </div>
                </th>
                {days.map(day => (
                  <th key={day} className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {uniqueStartTimes.map(time => (
                <tr key={time} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-500 border-r border-slate-200 sticky left-0 z-10 bg-white print-bg-white">
                    {time}
                  </td>
                  {days.map(day => {
                    const classes = gridData?.[day]?.[time] || [];
                    return (
                      <td key={`${day}-${time}`} className="px-3 py-3 align-top h-32 w-1/5 border-r border-slate-100 last:border-0 print-cell">
                        <div className="flex flex-col gap-2">
                          {classes.map((cls: any, idx: number) => {
                             const hasConflict = cls.geneConflicts && cls.geneConflicts.length > 0;
                             const isLab = cls.course.type === 'LAB';
                             
                             return (
                                <div 
                                    key={idx} 
                                    onClick={() => setSelectedCourse(cls)}
                                    className={`relative p-3 rounded-xl border backdrop-blur-sm transition-transform hover:scale-[1.02] cursor-pointer shadow-sm
                                        ${getSeverityStyle(cls.geneConflicts)}
                                        ${hasConflict ? 'border-transparent' : (COLOR_MAP[cls.course.level] || 'bg-slate-100 border-slate-200 text-slate-700')}
                                        ${isLab && !hasConflict ? 'border-l-4 border-l-purple-400' : ''}
                                    `}
                                     style={hasConflict ? { borderColor: 'transparent' } : {}}
                                >
                                    {/* Conflict Overlay Background */}
                                    {hasConflict && (
                                        <div className={`absolute inset-0 opacity-10 rounded-xl bg-red-500`}></div>
                                    )}

                                    {hasConflict && (
                                        <div className="absolute -top-1 -right-1 z-20">
                                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">!</span>
                                        </div>
                                    )}
                                    
                                    <div className="relative z-10">
                                        <div className="flex justify-between items-start mb-1">
                                            <span className="font-bold text-xs tracking-tight">{cls.course.code}</span>
                                            <div className="flex flex-col items-end">
                                                <span className={`text-[10px] uppercase font-bold opacity-70 border border-current px-1 rounded flex items-center gap-1 ${isLab ? 'text-purple-700 bg-white/50' : ''}`}>
                                                    {isLab && <FlaskConical size={8} />}
                                                    {cls.course.level}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="text-xs font-medium truncate mb-2" title={cls.course.title}>
                                            {cls.course.title}
                                        </div>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1.5 opacity-90 text-[11px]">
                                                <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                                                <span className="truncate">{cls.room.name}</span>
                                            </div>
                                             {isLab && (
                                                <div className="text-[9px] uppercase tracking-wide font-bold opacity-80 text-purple-700 bg-purple-100/50 w-fit px-1 rounded">Practical</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                             );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
