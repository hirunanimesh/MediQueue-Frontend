import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/constants/api';
import type { ReceptionistSession } from '@/types/receptionist.types';

interface StandardResponse<T> {
  code: number;
  message: string;
  data: T;
}

const unwrap = <T>(response: T | StandardResponse<T>): T => {
  if (response && typeof response === 'object' && 'data' in response) {
    return response.data as T;
  }
  return response as T;
};

export const getUpcomingReceptionistSessions = async (): Promise<ReceptionistSession[]> => {
  const { data } = await axiosInstance.get<
    ReceptionistSession[] | StandardResponse<ReceptionistSession[]>
  >(API_ENDPOINTS.RECEPTIONIST.UPCOMING_SESSIONS);
  return unwrap(data);
};

export const getReceptionistSession = async (sessionId: number): Promise<ReceptionistSession> => {
  const { data } = await axiosInstance.get<
    ReceptionistSession | StandardResponse<ReceptionistSession>
  >(API_ENDPOINTS.RECEPTIONIST.SESSION(sessionId));
  return unwrap(data);
};

export const startReceptionistSession = async (sessionId: number): Promise<ReceptionistSession> => {
  const { data } = await axiosInstance.post<
    ReceptionistSession | StandardResponse<ReceptionistSession>
  >(API_ENDPOINTS.RECEPTIONIST.START_SESSION(sessionId));
  return unwrap(data);
};

export const advanceReceptionistQueue = async (sessionId: number): Promise<ReceptionistSession> => {
  const { data } = await axiosInstance.post<
    ReceptionistSession | StandardResponse<ReceptionistSession>
  >(API_ENDPOINTS.RECEPTIONIST.NEXT_PATIENT(sessionId));
  return unwrap(data);
};

export const endReceptionistSession = async (sessionId: number): Promise<ReceptionistSession> => {
  const { data } = await axiosInstance.post<
    ReceptionistSession | StandardResponse<ReceptionistSession>
  >(API_ENDPOINTS.RECEPTIONIST.END_SESSION(sessionId));
  return unwrap(data);
};
