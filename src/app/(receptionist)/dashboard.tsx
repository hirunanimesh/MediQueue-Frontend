import { useRouter } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { getUpcomingReceptionistSessions, startReceptionistSession } from '@/api/receptionist';
import type { ReceptionistSession } from '@/types/receptionist.types';
import { useAuth } from '@/hooks/useAuth';
import { roleDashboardRoute } from '@/navigation/RoleRouter';

const getErrorMessage = (error: any): string =>
  error?.response?.data?.data || error?.response?.data?.message || error?.message || 'Please try again.';

const formatDate = (value: string): string => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
};

const ReceptionistDashboard = () => {
  const router = useRouter();
  const { role, isHydrating, logout } = useAuth();
  const [sessions, setSessions] = useState<ReceptionistSession[]>([]);
  const [selectedCenterId, setSelectedCenterId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingError, setLoadingError] = useState('');
  const [startingSessionId, setStartingSessionId] = useState<number | null>(null);

  const loadSessions = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);

    try {
      const result = await getUpcomingReceptionistSessions();
      setSessions(result);
      setLoadingError('');
    } catch (error: any) {
      setLoadingError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const loadSessionsFromEffect = useEffectEvent(() => {
    void loadSessions();
  });

  useEffect(() => {
    if (!isHydrating && role !== 'RECEPTIONIST') {
      router.replace(roleDashboardRoute(role));
    }
  }, [isHydrating, role, router]);

  useEffect(() => {
    if (!isHydrating && role === 'RECEPTIONIST') {
      loadSessionsFromEffect();
    }
  }, [isHydrating, role]);

  const centers = useMemo(() => {
    const centerById = new Map<number, string>();
    sessions.forEach((session) => centerById.set(session.medicalCenterId, session.medicalCenterName));
    return Array.from(centerById, ([id, name]) => ({ id, name }));
  }, [sessions]);

  const visibleSessions = useMemo(
    () => selectedCenterId == null
      ? sessions
      : sessions.filter((session) => session.medicalCenterId === selectedCenterId),
    [selectedCenterId, sessions],
  );

  const handleLogout = async () => {
    try {
      await logout();
      router.replace(roleDashboardRoute(null));
    } catch {
      // The auth context handles clearing the local session.
    }
  };

  const handleStart = async (session: ReceptionistSession) => {
    setStartingSessionId(session.id);
    try {
      const startedSession = await startReceptionistSession(session.id);
      router.push({
        pathname: '/(receptionist)/queue-manager',
        params: { sessionId: String(startedSession.id) },
      });
    } catch (error: any) {
      Alert.alert('Could not start session', getErrorMessage(error));
    } finally {
      setStartingSessionId(null);
    }
  };

  if (isHydrating || role !== 'RECEPTIONIST') {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <View className="flex-row items-center justify-between border-b border-slate-200 bg-white px-5 pb-4 pt-12">
        <View>
          <Text className="text-2xl font-bold text-slate-900">Receptionist Dashboard</Text>
          <Text className="mt-1 text-sm text-slate-500">Upcoming sessions at your centers</Text>
        </View>
        <Pressable onPress={handleLogout} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2">
          <Text className="font-semibold text-red-700">Logout</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerClassName="gap-4 p-4"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void loadSessions(true)} />}
      >
        <View className="gap-2">
          <Text className="font-semibold text-slate-800">Filter by medical center</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            <Pressable
              onPress={() => setSelectedCenterId(null)}
              className={`rounded-full px-4 py-2 ${selectedCenterId == null ? 'bg-blue-600' : 'border border-slate-300 bg-white'}`}
            >
              <Text className={`font-medium ${selectedCenterId == null ? 'text-white' : 'text-slate-700'}`}>All centers</Text>
            </Pressable>
            {centers.map((center) => {
              const selected = selectedCenterId === center.id;
              return (
                <Pressable
                  key={center.id}
                  onPress={() => setSelectedCenterId(center.id)}
                  className={`rounded-full px-4 py-2 ${selected ? 'bg-blue-600' : 'border border-slate-300 bg-white'}`}
                >
                  <Text className={`font-medium ${selected ? 'text-white' : 'text-slate-700'}`}>{center.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {isLoading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-3 text-slate-500">Loading sessions…</Text>
          </View>
        ) : loadingError ? (
          <View className="items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
            <Text className="text-center text-sm text-red-700">{loadingError}</Text>
            <Pressable onPress={() => { setIsLoading(true); void loadSessions(); }} className="rounded-lg bg-red-600 px-4 py-2">
              <Text className="font-semibold text-white">Try again</Text>
            </Pressable>
          </View>
        ) : visibleSessions.length === 0 ? (
          <View className="items-center rounded-2xl border border-slate-200 bg-white p-6">
            <Text className="text-base font-semibold text-slate-800">No upcoming sessions</Text>
            <Text className="mt-1 text-center text-sm text-slate-500">
              Upcoming sessions assigned to you will appear here.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {visibleSessions.map((session) => (
              <View key={session.id} className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-lg font-bold text-slate-900">{session.medicalCenterName}</Text>
                    <Text className="mt-1 text-sm text-slate-600">Doctor: {session.doctorName || '—'}</Text>
                  </View>
                  <View className="rounded-full bg-amber-100 px-3 py-1">
                    <Text className="text-xs font-bold text-amber-800">UPCOMING</Text>
                  </View>
                </View>
                <View className="flex-row flex-wrap gap-x-5 gap-y-1">
                  <Text className="text-sm text-slate-600">Date: {formatDate(session.sessionDate)}</Text>
                  <Text className="text-sm text-slate-600">Time: {session.startTime} – {session.endTime}</Text>
                  <Text className="text-sm text-slate-600">Capacity: {session.maxPatients}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleStart(session)}
                  disabled={startingSessionId != null}
                  className={`items-center rounded-xl bg-emerald-600 py-3 ${startingSessionId != null ? 'opacity-60' : ''}`}
                >
                  <Text className="font-semibold text-white">
                    {startingSessionId === session.id ? 'Starting…' : 'Start session'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

export default ReceptionistDashboard;
