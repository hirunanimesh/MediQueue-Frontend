

export const API_BASE_URL = 'http://10.243.177.41:8083';

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    REGISTER_PATIENT: '/api/v1/auth/register/patient',
    REGISTER_DOCTOR: '/api/v1/auth/register/doctor',
    REGISTER_RECEPTIONIST: '/api/v1/auth/register/recep',
  },
  MEDICAL_CENTER: {
    CREATE: '/api/v1/medical-center/create',
    UPDATE: (id: number | string) => `/api/v1/medical-center/update/${id}`,
    OWNED: '/api/v1/medical-center/owned-medical-centers',
    ASSIGNED: '/api/v1/medical-center/assigned-medical-centers',
    ALL: '/api/v1/medical-center/all-medical-centers',
  },
  SESSION_TEMPLATE: {
    CREATE: '/api/v1/session-template/create',
  },
  SESSION: {
    UPCOMING_BY_MEDICAL_CENTER: (id: number | string) => `/api/v1/session/upcoming/${id}`,
  },
  PATIENT: {
    BOOK_SESSION: '/api/v1/patient/bookings',
    BOOKINGS: '/api/v1/patient/bookings',
  },
  DOCTOR: {
    REQUESTABLE_MEDICAL_CENTERS: '/api/v1/doctor/getReqMedicalCenters',
    REQUEST_MEDICAL_CENTER: '/api/v1/doctor/request',
    SENT_REQUESTS: '/api/v1/doctor/getRequests',
    INCOMING_REQUESTS: '/api/v1/doctor/incomingRequests',
    SOLVE_REQUEST: (requestId: number | string, status: 'ACCEPTED' | 'REJECTED') =>
      `/api/v1/doctor/solveRequest/${requestId}/${status}`,
  },
  RECEPTIONIST: {
    UPCOMING_SESSIONS: '/api/v1/receptionist/sessions',
    SESSION: (sessionId: number | string) => `/api/v1/receptionist/sessions/${sessionId}`,
    START_SESSION: (sessionId: number | string) => `/api/v1/receptionist/sessions/${sessionId}/start`,
    NEXT_PATIENT: (sessionId: number | string) => `/api/v1/receptionist/sessions/${sessionId}/next`,
    END_SESSION: (sessionId: number | string) => `/api/v1/receptionist/sessions/${sessionId}/end`,
  },
} as const;

