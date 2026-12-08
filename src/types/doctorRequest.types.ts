export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface DoctorRequest {
  id: number;
  doctorName: string;
  medicalCenterName: string;
  status: RequestStatus;
  contactNumber: string;
}

export interface RequestableMedicalCenter {
  id: number;
  name: string;
  address?: string;
}

export interface RequestMedicalCenterPayload {
  medicalCenterId: number;
}
