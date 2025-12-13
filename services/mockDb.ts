
import { Course, Lecturer, Room, TimeSlot, User, UserRole, AppState, GaConfig, Snapshot } from '../types';
import { DEPARTMENTS as INITIAL_DEPARTMENTS_CONST } from '../constants';

// Initial Mock Data
const INITIAL_ROOMS: Room[] = [
  { id: 'r1', name: 'Lecture Hall A', capacity: 100, type: 'LECTURE_HALL', unavailableSlotIds: [] },
  { id: 'r2', name: 'Room 101', capacity: 50, type: 'LECTURE_HALL', unavailableSlotIds: [] },
  { id: 'r3', name: 'Computer Lab 1', capacity: 30, type: 'LAB', unavailableSlotIds: [] },
  { id: 'r4', name: 'Seminar Room', capacity: 25, type: 'LECTURE_HALL', unavailableSlotIds: [] },
  { id: 'r5', name: 'Physics Lab', capacity: 30, type: 'LAB', unavailableSlotIds: [] },
  { id: 'r6', name: 'Engineering Workshop', capacity: 60, type: 'LAB', unavailableSlotIds: [] },
  { id: 'r7', name: 'Main Auditorium', capacity: 200, type: 'LECTURE_HALL', unavailableSlotIds: [] },
];

const INITIAL_LECTURERS: Lecturer[] = [
  { id: 'l1', name: 'Dr. Smith', unavailableSlotIds: [] },
  { id: 'l2', name: 'Prof. Johnson', unavailableSlotIds: [] },
  { id: 'l3', name: 'Dr. Emily Davis', unavailableSlotIds: [] },
  { id: 'l4', name: 'Mr. Brown', unavailableSlotIds: [] },
  { id: 'l5', name: 'Dr. Alan Turing', unavailableSlotIds: [] },
  { id: 'l6', name: 'Prof. Curie', unavailableSlotIds: [] },
  { id: 'l7', name: 'Dr. Feynman', unavailableSlotIds: [] },
];

const INITIAL_COURSES: Course[] = [
  // Year 1
  { id: 'c1', code: 'CS101', title: 'Intro to CS', level: '100', semester: '1', departments: ['CS'], lecturerId: 'l1', durationHours: 2, type: 'LECTURE_HALL' },
  { id: 'c2', code: 'CS102', title: 'Programming I', level: '100', semester: '1', departments: ['CS'], lecturerId: 'l4', durationHours: 2, type: 'LAB' },
  { id: 'c3', code: 'MATH101', title: 'Calculus I', level: '100', semester: '1', departments: ['CS', 'MATH', 'ENG'], lecturerId: 'l2', durationHours: 1, type: 'LECTURE_HALL' },
  { id: 'c8', code: 'ENG101', title: 'Communication', level: '100', semester: '1', departments: ['CS', 'ENG'], lecturerId: 'l2', durationHours: 1, type: 'LECTURE_HALL' },
  
  // Year 2
  { id: 'c4', code: 'CS201', title: 'Data Structures', level: '200', semester: '1', departments: ['CS'], lecturerId: 'l1', durationHours: 1, type: 'LECTURE_HALL' },
  { id: 'c5', code: 'CS202', title: 'Algorithms', level: '200', semester: '2', departments: ['CS'], lecturerId: 'l3', durationHours: 1, type: 'LECTURE_HALL' },
  
  // Year 3
  { id: 'c6', code: 'CS301', title: 'Operating Systems', level: '300', semester: '1', departments: ['CS'], lecturerId: 'l4', durationHours: 2, type: 'LAB' },
  { id: 'c7', code: 'CS302', title: 'Artificial Intelligence', level: '300', semester: '2', departments: ['CS'], lecturerId: 'l3', durationHours: 1, type: 'LECTURE_HALL' },
  
  // Year 4
  { id: 'c11', code: 'CS401', title: 'Software Engineering', level: '400', semester: '1', departments: ['CS'], lecturerId: 'l1', durationHours: 2, type: 'LECTURE_HALL' },
  { id: 'c12', code: 'CS402', title: 'Final Year Project I', level: '400', semester: '1', departments: ['CS'], lecturerId: 'l5', durationHours: 3, type: 'LAB' },

  // Year 5
  { id: 'c9', code: 'PHY501', title: 'Quantum Mechanics', level: '500', semester: '1', departments: ['PHY'], lecturerId: 'l7', durationHours: 2, type: 'LECTURE_HALL' },
  { id: 'c13', code: 'ENG502', title: 'Advanced Robotics', level: '500', semester: '1', departments: ['ENG'], lecturerId: 'l6', durationHours: 2, type: 'LAB' },

  // Year 6 (e.g., Med or Architecture)
  { id: 'c10', code: 'MED601', title: 'Clinical Rotation', level: '600', semester: '1', departments: ['MED'], lecturerId: 'l6', durationHours: 3, type: 'LAB' },
  { id: 'c14', code: 'MED602', title: 'Advanced Surgery', level: '600', semester: '2', departments: ['MED'], lecturerId: 'l7', durationHours: 2, type: 'LECTURE_HALL' },
];

const DEFAULT_GA_CONFIG: GaConfig = {
  populationSize: 50,
  mutationRate: 0.1,
  elitismCount: 2,
  maxGenerations: 50
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

const generateTimeSlots = (): TimeSlot[] => {
  const slots: TimeSlot[] = [];
  let idCounter = 1;
  DAYS.forEach(day => {
    HOURS.forEach(startTime => {
      const startHour = parseInt(startTime.split(':')[0]);
      const endHour = startHour + 1;
      const endTime = `${endHour.toString().padStart(2, '0')}:00`;
      slots.push({
        id: `t${idCounter++}`,
        day,
        startTime,
        endTime,
        label: `${day} ${startTime}-${endTime}`
      });
    });
  });
  return slots;
};

const INITIAL_SLOTS = generateTimeSlots();

// Simulated Persistence
class MockDB {
  private state: AppState;
  private snapshots: Snapshot[] = [];

  constructor() {
    const saved = localStorage.getItem('scheduler_db');
    const savedSnapshots = localStorage.getItem('scheduler_snapshots');
    
    if (saved) {
      this.state = JSON.parse(saved);
      // Data Migration
      this.state.rooms.forEach(r => { if (!r.unavailableSlotIds) r.unavailableSlotIds = []; });
      this.state.lecturers.forEach(l => { if (!l.unavailableSlotIds) l.unavailableSlotIds = []; });
      this.state.courses.forEach(c => { if (!c.departments) c.departments = ['CS']; if (!c.semester) c.semester = '1'; });
      if (!this.state.definedDepartments) this.state.definedDepartments = INITIAL_DEPARTMENTS_CONST;
      if (!this.state.activeSession) this.state.activeSession = "2023/2024";
      if (!this.state.activeSemester) this.state.activeSemester = "1";
      if (!this.state.gaConfig) {
        this.state.gaConfig = DEFAULT_GA_CONFIG;
      }
    } else {
      this.state = {
        courses: INITIAL_COURSES,
        rooms: INITIAL_ROOMS,
        lecturers: INITIAL_LECTURERS,
        timeSlots: INITIAL_SLOTS,
        definedDepartments: INITIAL_DEPARTMENTS_CONST,
        activeSession: "2023/2024",
        activeSemester: "1",
        generatedSchedule: null,
        isGenerating: false,
        generationProgress: 0,
        bestFitness: 0,
        gaConfig: DEFAULT_GA_CONFIG
      };
    }

    if (savedSnapshots) {
      this.snapshots = JSON.parse(savedSnapshots);
    }
  }

  private save() {
    localStorage.setItem('scheduler_db', JSON.stringify(this.state));
  }

  private saveSnapshots() {
    localStorage.setItem('scheduler_snapshots', JSON.stringify(this.snapshots));
  }

  async getInitialData(): Promise<Omit<AppState, 'isGenerating' | 'generationProgress'>> {
    await new Promise(r => setTimeout(r, 500));
    return {
      courses: this.state.courses,
      rooms: this.state.rooms,
      lecturers: this.state.lecturers,
      timeSlots: this.state.timeSlots,
      definedDepartments: this.state.definedDepartments,
      activeSession: this.state.activeSession,
      activeSemester: this.state.activeSemester,
      generatedSchedule: this.state.generatedSchedule,
      bestFitness: this.state.bestFitness,
      gaConfig: this.state.gaConfig
    };
  }

  async addCourse(course: Course): Promise<Course> {
    await new Promise(r => setTimeout(r, 100));
    this.state.courses.push(course);
    this.save();
    return course;
  }

  async updateCourse(course: Course): Promise<void> {
    await new Promise(r => setTimeout(r, 100));
    const idx = this.state.courses.findIndex(c => c.id === course.id);
    if (idx !== -1) {
        this.state.courses[idx] = course;
        this.save();
    }
  }
  
  async addCoursesBulk(courses: Course[]): Promise<void> {
    await new Promise(r => setTimeout(r, 300));
    courses.forEach(newCourse => {
        const idx = this.state.courses.findIndex(c => c.id === newCourse.id);
        if (idx !== -1) {
            this.state.courses[idx] = newCourse;
        } else {
            this.state.courses.push(newCourse);
        }
    });
    this.save();
  }

  async deleteCourse(id: string): Promise<void> {
    await new Promise(r => setTimeout(r, 100));
    this.state.courses = this.state.courses.filter(c => c.id !== id);
    this.save();
  }

  async updateGaConfig(config: GaConfig): Promise<void> {
    await new Promise(r => setTimeout(r, 200));
    this.state.gaConfig = config;
    this.save();
  }
  
  async updateSessionSettings(session: string, semester: string): Promise<void> {
      await new Promise(r => setTimeout(r, 100));
      this.state.activeSession = session;
      this.state.activeSemester = semester;
      this.save();
  }

  async updateRoom(room: Room): Promise<void> {
    await new Promise(r => setTimeout(r, 100));
    const idx = this.state.rooms.findIndex(r => r.id === room.id);
    if (idx !== -1) {
        this.state.rooms[idx] = room;
        this.save();
    }
  }

  async updateLecturer(lecturer: Lecturer): Promise<void> {
    await new Promise(r => setTimeout(r, 100));
    const idx = this.state.lecturers.findIndex(l => l.id === lecturer.id);
    if (idx !== -1) {
        this.state.lecturers[idx] = lecturer;
        this.save();
    }
  }
  
  async addDepartment(name: string): Promise<void> {
      await new Promise(r => setTimeout(r, 100));
      if (!this.state.definedDepartments.includes(name)) {
          this.state.definedDepartments.push(name);
          this.save();
      }
  }
  
  async removeDepartment(name: string): Promise<void> {
      await new Promise(r => setTimeout(r, 100));
      this.state.definedDepartments = this.state.definedDepartments.filter(d => d !== name);
      this.save();
  }

  async saveSchedule(schedule: any): Promise<void> {
    this.state.generatedSchedule = schedule;
    this.save();
  }

  async createSnapshot(name: string): Promise<Snapshot> {
      const snapshot: Snapshot = {
          id: `snap_${Date.now()}`,
          name,
          timestamp: Date.now(),
          data: JSON.parse(JSON.stringify(this.state))
      };
      this.snapshots.push(snapshot);
      this.saveSnapshots();
      return snapshot;
  }

  async getSnapshots(): Promise<Snapshot[]> {
      return this.snapshots;
  }

  async loadSnapshot(id: string): Promise<void> {
      const snapshot = this.snapshots.find(s => s.id === id);
      if (snapshot) {
          this.state = JSON.parse(JSON.stringify(snapshot.data));
          this.save();
      }
  }

  async deleteSnapshot(id: string): Promise<void> {
      this.snapshots = this.snapshots.filter(s => s.id !== id);
      this.saveSnapshots();
  }
}

export const db = new MockDB();

export const mockLogin = async (role: UserRole): Promise<User> => {
    await new Promise(r => setTimeout(r, 600));
    return {
        id: 'user-1',
        name: role === UserRole.ADMIN ? 'Admin User' : (role === UserRole.LECTURER ? 'Dr. Smith' : 'Student'),
        role: role,
        email: 'user@university.edu',
        notificationPreferences: {
            notify1Hour: true,
            notify30Min: false,
            notify15Min: true
        }
    };
};
