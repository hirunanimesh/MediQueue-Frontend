export interface QueueAction {
  patientId: string;
  action: 'next' | 'absent' | 'complete';
}

export type ReceptionistSessionStatus = 'UPCOMING' | 'RUNNING' | 'COMPLETED' | 'CANCELLED';

export interface ReceptionistSession {
  id: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  maxPatients: number;
  currentNumber: number;
  status: ReceptionistSessionStatus;
  startedAt: string | null;
  endedAt: string | null;
  medicalCenterId: number;
  medicalCenterName: string;
  doctorName: string;
}
