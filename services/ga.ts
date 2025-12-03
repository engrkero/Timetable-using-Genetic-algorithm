
import { Course, Gene, Schedule, Room, TimeSlot, ClassSession, AppState, Conflict, GaConfig } from '../types';

// Helper to get random item from array
const randomChoice = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// 1. Initialization
const generateChromosome = (sessions: ClassSession[], rooms: Room[], slots: TimeSlot[]): Schedule => {
  const genes: Gene[] = sessions.map(session => ({
    classSessionId: session.id,
    roomId: randomChoice(rooms).id,
    timeSlotId: randomChoice(slots).id
  }));
  return { genes, fitness: 0, conflicts: 0, conflictDetails: [] };
};

// 2. Fitness Function
const calculateFitness = (schedule: Schedule, data: AppState): Schedule => {
  const conflictDetails: Conflict[] = [];
  const genes = schedule.genes;

  // Internal cache for course lookups
  const getCourse = (sessionId: string) => {
    const courseId = sessionId.split('_')[0]; // Format: c1_1
    return data.courses.find(c => c.id === courseId);
  };

  const getLecturer = (lecturerId: string) => {
      return data.lecturers.find(l => l.id === lecturerId);
  };

  const getRoom = (roomId: string) => {
      return data.rooms.find(r => r.id === roomId);
  };

  for (let i = 0; i < genes.length; i++) {
    const g1 = genes[i];
    const c1 = getCourse(g1.classSessionId);
    const room1 = getRoom(g1.roomId);
    
    if (!c1 || !room1) continue;

    // CONSTRAINT: Room Suitability (Lab vs Lecture Hall)
    if (c1.type !== room1.type) {
        conflictDetails.push({
            geneIndex: i,
            classSessionId: g1.classSessionId,
            type: "RoomSuitability",
            description: `${c1.code} (${c1.type}) assigned to ${room1.name} (${room1.type})`,
            severity: "MEDIUM"
        });
    }

    // CONSTRAINT: Room Availability (User Defined)
    if (room1.unavailableSlotIds && room1.unavailableSlotIds.includes(g1.timeSlotId)) {
        conflictDetails.push({
            geneIndex: i,
            classSessionId: g1.classSessionId,
            type: "RoomAvailability",
            description: `Room ${room1.name} unavailable`,
            severity: "HIGH"
        });
    }

    // CONSTRAINT: Lecturer Availability (User Defined)
    const lecturer1 = getLecturer(c1.lecturerId);
    if (lecturer1 && lecturer1.unavailableSlotIds && lecturer1.unavailableSlotIds.includes(g1.timeSlotId)) {
        conflictDetails.push({
            geneIndex: i,
            classSessionId: g1.classSessionId,
            type: "LecturerAvailability",
            description: `${lecturer1.name} unavailable`,
            severity: "HIGH"
        });
    }

    // Compare against other genes
    for (let j = i + 1; j < genes.length; j++) {
      const g2 = genes[j];
      const c2 = getCourse(g2.classSessionId);
      
      if (!c2) continue;

      // Filter: Only check if time slots are the same
      if (g1.timeSlotId === g2.timeSlotId) {
          
          // CONSTRAINT: Room Double Booking
          if (g1.roomId === g2.roomId) {
            conflictDetails.push({
                geneIndex: i,
                classSessionId: g1.classSessionId,
                type: "DoubleBooking",
                description: `Room ${room1.name} double booked: ${c1.code} & ${c2.code}`,
                severity: "HIGH"
            });
             conflictDetails.push({
                geneIndex: j,
                classSessionId: g2.classSessionId,
                type: "DoubleBooking",
                description: `Room ${room1.name} double booked: ${c1.code} & ${c2.code}`,
                severity: "HIGH"
            });
          }

          // CONSTRAINT: Lecturer Double Booking (Overlap)
          if (c1.lecturerId === c2.lecturerId) {
            const lecturerName = getLecturer(c1.lecturerId)?.name || 'Lecturer';
            conflictDetails.push({
                geneIndex: i,
                classSessionId: g1.classSessionId,
                type: "LecturerOverlap",
                description: `${lecturerName} has ${c1.code} & ${c2.code} at same time`,
                severity: "HIGH"
            });
             conflictDetails.push({
                geneIndex: j,
                classSessionId: g2.classSessionId,
                type: "LecturerOverlap",
                description: `${lecturerName} has ${c1.code} & ${c2.code} at same time`,
                severity: "HIGH"
            });
          }

          // CONSTRAINT: Student Group (Level + Department) Overlap
          // Conflict if same Level AND they share a Department
          if (c1.level === c2.level) {
             const sharedDepts = c1.departments.filter(d => c2.departments.includes(d));
             if (sharedDepts.length > 0) {
                 conflictDetails.push({
                    geneIndex: i,
                    classSessionId: g1.classSessionId,
                    type: "LevelOverlap",
                    description: `${sharedDepts.join('/')} L${c1.level} students have ${c1.code} & ${c2.code}`,
                    severity: "HIGH"
                });
                 conflictDetails.push({
                    geneIndex: j,
                    classSessionId: g2.classSessionId,
                    type: "LevelOverlap",
                    description: `${sharedDepts.join('/')} L${c1.level} students have ${c1.code} & ${c2.code}`,
                    severity: "HIGH"
                });
             }
          }
      }
    }
  }
  
  schedule.conflictDetails = conflictDetails;
  schedule.conflicts = conflictDetails.length;
  
  // Fitness function
  schedule.fitness = 1 / (1 + schedule.conflicts * 0.5); 
  return schedule;
};

// 3. Selection (Tournament)
const selectParent = (population: Schedule[]): Schedule => {
  const tournamentSize = 5;
  let best: Schedule | null = null;
  for (let i = 0; i < tournamentSize; i++) {
    const candidate = randomChoice(population);
    if (!best || candidate.fitness > best.fitness) {
      best = candidate;
    }
  }
  return best!;
};

// 4. Crossover (Single Point)
const crossover = (p1: Schedule, p2: Schedule): Schedule => {
  const midpoint = Math.floor(Math.random() * p1.genes.length);
  const childGenes = [
    ...p1.genes.slice(0, midpoint),
    ...p2.genes.slice(midpoint)
  ];
  return { genes: childGenes, fitness: 0, conflicts: 0, conflictDetails: [] };
};

// 5. Mutation
const mutate = (schedule: Schedule, rooms: Room[], slots: TimeSlot[], mutationRate: number): Schedule => {
  const newGenes = schedule.genes.map(gene => {
    if (Math.random() < mutationRate) {
      return {
        ...gene,
        roomId: Math.random() > 0.5 ? randomChoice(rooms).id : gene.roomId,
        timeSlotId: Math.random() > 0.5 ? randomChoice(slots).id : gene.timeSlotId
      };
    }
    return gene;
  });
  return { genes: newGenes, fitness: 0, conflicts: 0, conflictDetails: [] };
};

// MAIN GA CLASS
export class GeneticScheduler {
  private data: AppState;
  private sessions: ClassSession[];
  private config: GaConfig;

  constructor(data: AppState, config: GaConfig) {
    this.data = data;
    this.config = config;
    
    // Create sessions based on Duration
    this.sessions = [];
    data.courses.forEach(c => {
        const duration = c.durationHours || 1;
        for (let i = 1; i <= duration; i++) {
            this.sessions.push({
                id: `${c.id}_${i}`,
                courseId: c.id,
                sessionIndex: i
            });
        }
    });
  }

  public runGeneration(population: Schedule[]): Schedule[] {
    const sortedPop = [...population].sort((a, b) => b.fitness - a.fitness);
    
    // Elitism
    const newPopulation = sortedPop.slice(0, this.config.elitismCount);

    while (newPopulation.length < this.config.populationSize) {
      const p1 = selectParent(population);
      const p2 = selectParent(population);
      let child = crossover(p1, p2);
      child = mutate(child, this.data.rooms, this.data.timeSlots, this.config.mutationRate);
      child = calculateFitness(child, this.data);
      newPopulation.push(child);
    }

    return newPopulation;
  }

  public generateInitialPopulation(): Schedule[] {
    const pop: Schedule[] = [];
    for (let i = 0; i < this.config.populationSize; i++) {
      let sched = generateChromosome(this.sessions, this.data.rooms, this.data.timeSlots);
      sched = calculateFitness(sched, this.data);
      pop.push(sched);
    }
    return pop;
  }
}
