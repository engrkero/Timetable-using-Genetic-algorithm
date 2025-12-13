
export enum UserRole {
  ADMIN = 'ADMIN',
  LECTURER = 'LECTURER',
  STUDENT = 'STUDENT'
}

export interface NotificationPreferences {
  notify1Hour: boolean;
  notify30Min: boolean;
  notify15Min: boolean;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  notificationPreferences: NotificationPreferences;
}

export type RoomType = 'LECTURE_HALL' | 'LAB';

export interface Room {
  id: string;
  name: string;
  capacity: number;
  type: RoomType;
  unavailableSlotIds?: string[]; // IDs of TimeSlots where room cannot be used
}

export interface Lecturer {
  id: string;
  name: string;
  unavailableSlotIds?: string[]; // IDs of TimeSlots where lecturer cannot teach
}

export interface Course {
  id: string;
  code: string;
  title: string;
  level: string; // e.g., "100", "200", "300", "400", "500", "600"
  semester: string; // "1" or "2"
  departments: string[]; // e.g. ["CS", "ENG", "MATH"]
  lecturerId: string;
  durationHours: number; // usually 1 or 2
  type: RoomType; // Requirement for the room
}

export interface TimeSlot {
  id: string;
  day: string; // Mon, Tue, Wed, Thu, Fri
  startTime: string; // "09:00"
  endTime: string; // "10:00"
  label: string; // "Mon 09:00 - 10:00"
}

// A 'Class' is a specific instance to be scheduled
export interface ClassSession {
  id: string;
  courseId: string;
  sessionIndex: number; // 1 of 2, etc.
}

export interface Gene {
  classSessionId: string;
  roomId: string;
  timeSlotId: string;
}

export interface Conflict {
  geneIndex: number; // Index in the genes array
  classSessionId: string;
  type: "DoubleBooking" | "RoomSuitability" | "LecturerAvailability" | "RoomAvailability" | "LevelOverlap" | "LecturerOverlap";
  description: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

export interface Schedule {
  genes: Gene[];
  fitness: number;
  conflicts: number;
  conflictDetails: Conflict[];
}

export interface GaConfig {
  populationSize: number;
  mutationRate: number;
  elitismCount: number;
  maxGenerations: number;
}

export interface AppState {
  courses: Course[];
  rooms: Room[];
  lecturers: Lecturer[];
  timeSlots: TimeSlot[];
  definedDepartments: string[];
  activeSession: string; // e.g., "2023/2024"
  activeSemester: string; // "1" or "2"
  generatedSchedule: Schedule | null;
  isGenerating: boolean;
  generationProgress: number;
  bestFitness: number;
  gaConfig: GaConfig;
}

export interface Snapshot {
  id: string;
  name: string;
  timestamp: number;
  data: AppState;
}
