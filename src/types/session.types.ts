export interface UpcomingSession {
  id: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  maxPatients: number;
  currentNumber: number;
  bookedCount: number;
  status: 'UPCOMING';
}

export interface PatientBooking {
  id: number;
  number: number;
  sessionId: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  medicalCenterName: string;
  doctorName: string;
  status: 'UPCOMING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';
}
