import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/constants/api';
import type { StandardResponse } from '@/types/medicalCenter.types';
import type { PatientBooking, UpcomingSession } from '@/types/session.types';

export const getUpcomingSessionsByMedicalCenter = async (
  medicalCenterId: number,
): Promise<StandardResponse<UpcomingSession[]> | UpcomingSession[]> => {
  const { data } = await axiosInstance.get(
    API_ENDPOINTS.SESSION.UPCOMING_BY_MEDICAL_CENTER(medicalCenterId),
  );
  return data;
};

export const bookSession = async (sessionId: number): Promise<StandardResponse<PatientBooking>> => {
  const { data } = await axiosInstance.post<StandardResponse<PatientBooking>>(
    API_ENDPOINTS.PATIENT.BOOK_SESSION,
    { sessionId },
  );
  return data;
};

export const getPatientBookings = async (): Promise<
  StandardResponse<PatientBooking[]> | PatientBooking[]
> => {
  const { data } = await axiosInstance.get(API_ENDPOINTS.PATIENT.BOOKINGS);
  return data;
};
