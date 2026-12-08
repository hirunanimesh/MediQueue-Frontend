import { axiosInstance } from '@/api/axiosInstance';
import { API_ENDPOINTS } from '@/constants/api';
import type {
  DoctorRequest,
  RequestableMedicalCenter,
  RequestStatus,
} from '@/types/doctorRequest.types';

type ApiEnvelope<T> = {
  data?: T;
};

const extractList = <T>(response: T[] | ApiEnvelope<T[]>): T[] => {
  if (Array.isArray(response)) return response;
  if (response && Array.isArray(response.data)) return response.data;
  return [];
};

export const getRequestableMedicalCenters = async (): Promise<RequestableMedicalCenter[]> => {
  const { data } = await axiosInstance.get<
    RequestableMedicalCenter[] | ApiEnvelope<RequestableMedicalCenter[]>
  >(API_ENDPOINTS.DOCTOR.REQUESTABLE_MEDICAL_CENTERS);
  return extractList(data);
};

export const requestMedicalCenter = async (medicalCenterId: number): Promise<void> => {
  await axiosInstance.post(API_ENDPOINTS.DOCTOR.REQUEST_MEDICAL_CENTER, { medicalCenterId });
};

export const getSentMedicalCenterRequests = async (): Promise<DoctorRequest[]> => {
  const { data } = await axiosInstance.get<DoctorRequest[] | ApiEnvelope<DoctorRequest[]>>(
    API_ENDPOINTS.DOCTOR.SENT_REQUESTS,
  );
  return extractList(data);
};

export const getIncomingMedicalCenterRequests = async (): Promise<DoctorRequest[]> => {
  const { data } = await axiosInstance.get<DoctorRequest[] | ApiEnvelope<DoctorRequest[]>>(
    API_ENDPOINTS.DOCTOR.INCOMING_REQUESTS,
  );
  return extractList(data);
};

export const solveMedicalCenterRequest = async (
  requestId: number,
  status: Extract<RequestStatus, 'ACCEPTED' | 'REJECTED'>,
): Promise<void> => {
  await axiosInstance.patch(API_ENDPOINTS.DOCTOR.SOLVE_REQUEST(requestId, status));
};
