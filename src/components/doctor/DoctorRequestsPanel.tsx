import React, { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';

import {
  getIncomingMedicalCenterRequests,
  getSentMedicalCenterRequests,
  solveMedicalCenterRequest,
} from '@/api/doctor';
import type { DoctorRequest, RequestStatus } from '@/types/doctorRequest.types';

interface DoctorRequestsPanelProps {
  refreshKey: number;
}

const statusStyles: Record<RequestStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-red-100 text-red-700',
};

const getErrorMessage = (error: any): string =>
  error?.response?.data?.message || error?.message || 'Please try again.';

const RequestCard = ({
  request,
  incoming,
  isUpdating,
  onResolve,
}: {
  request: DoctorRequest;
  incoming: boolean;
  isUpdating: boolean;
  onResolve: (requestId: number, status: 'ACCEPTED' | 'REJECTED') => void;
}) => (
  <View className="rounded-xl border border-slate-200 bg-white p-4">
    <View className="flex-row items-start justify-between gap-2">
      <View className="flex-1">
        <Text className="font-semibold text-slate-900">{request.medicalCenterName}</Text>
        {incoming && (
          <Text className="mt-1 text-sm text-slate-600">
            Requested by: {request.doctorName || 'Doctor'}
          </Text>
        )}
        {incoming && !!request.contactNumber && (
          <Text className="mt-1 text-xs text-slate-500">Contact: {request.contactNumber}</Text>
        )}
      </View>
      <View className={`rounded-full px-2.5 py-1 ${statusStyles[request.status] ?? statusStyles.PENDING}`}>
        <Text className="text-xs font-bold">{request.status}</Text>
      </View>
    </View>

    {incoming && request.status === 'PENDING' && (
      <View className="mt-3 flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={() => onResolve(request.id, 'ACCEPTED')}
          disabled={isUpdating}
          className={`flex-1 items-center rounded-lg bg-emerald-600 py-2.5 ${isUpdating ? 'opacity-50' : ''}`}
        >
          <Text className="font-semibold text-white">{isUpdating ? 'Updating…' : 'Accept'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => onResolve(request.id, 'REJECTED')}
          disabled={isUpdating}
          className={`flex-1 items-center rounded-lg bg-red-50 py-2.5 ${isUpdating ? 'opacity-50' : ''}`}
        >
          <Text className="font-semibold text-red-700">Reject</Text>
        </Pressable>
      </View>
    )}
  </View>
);

export const DoctorRequestsPanel = ({ refreshKey }: DoctorRequestsPanelProps) => {
  const [incomingRequests, setIncomingRequests] = useState<DoctorRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<DoctorRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingRequestId, setUpdatingRequestId] = useState<number | null>(null);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    const [incomingResult, sentResult] = await Promise.allSettled([
      getIncomingMedicalCenterRequests(),
      getSentMedicalCenterRequests(),
    ]);

    if (incomingResult.status === 'fulfilled') {
      setIncomingRequests(incomingResult.value);
    } else {
      Alert.alert('Could not load incoming requests', getErrorMessage(incomingResult.reason));
    }

    if (sentResult.status === 'fulfilled') {
      setSentRequests(sentResult.value);
    } else {
      Alert.alert('Could not load sent requests', getErrorMessage(sentResult.reason));
    }
    setIsLoading(false);
  }, []);

  const loadRequestsFromEffect = useEffectEvent(() => {
    void loadRequests();
  });

  useEffect(() => {
    loadRequestsFromEffect();
  }, [refreshKey]);

  const handleResolve = async (requestId: number, status: 'ACCEPTED' | 'REJECTED') => {
    setUpdatingRequestId(requestId);
    try {
      await solveMedicalCenterRequest(requestId, status);
      await loadRequests();
    } catch (error: any) {
      Alert.alert('Could not update request', getErrorMessage(error));
    } finally {
      setUpdatingRequestId(null);
    }
  };

  return (
    <View className="gap-4 rounded-2xl border border-slate-200 bg-slate-100/70 p-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-slate-900">Medical center requests</Text>
          <Text className="mt-0.5 text-xs text-slate-500">Incoming and sent requests</Text>
        </View>
        <Pressable onPress={() => void loadRequests()} accessibilityRole="button">
          <Text className="px-2 py-1 font-semibold text-blue-700">Refresh</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View className="py-5">
          <ActivityIndicator color="#2563eb" />
        </View>
      ) : (
        <>
          <View className="gap-2.5">
            <Text className="font-semibold text-slate-800">Incoming ({incomingRequests.length})</Text>
            {incomingRequests.length ? incomingRequests.map((request) => (
              <RequestCard
                key={`incoming-${request.id}`}
                request={request}
                incoming
                isUpdating={updatingRequestId === request.id}
                onResolve={handleResolve}
              />
            )) : (
              <Text className="rounded-xl bg-white p-4 text-sm text-slate-500">No incoming requests.</Text>
            )}
          </View>

          <View className="gap-2.5">
            <Text className="font-semibold text-slate-800">Sent ({sentRequests.length})</Text>
            {sentRequests.length ? sentRequests.map((request) => (
              <RequestCard key={`sent-${request.id}`} request={request} incoming={false} isUpdating={false} onResolve={handleResolve} />
            )) : (
              <Text className="rounded-xl bg-white p-4 text-sm text-slate-500">You haven’t sent any requests.</Text>
            )}
          </View>
        </>
      )}
    </View>
  );
};
