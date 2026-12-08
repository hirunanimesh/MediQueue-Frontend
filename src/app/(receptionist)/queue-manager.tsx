import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import {
  advanceReceptionistQueue,
  endReceptionistSession,
  getReceptionistSession,
} from '@/api/receptionist';
import type { ReceptionistSession } from '@/types/receptionist.types';

const getErrorMessage = (error: any): string => {
  const responseData = error?.response?.data?.data;
  return error?.response?.data?.message
    || (typeof responseData === 'string' ? responseData : '')
    || error?.message
    || 'Please try again.';
};

const QueueManager = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const sessionIdParam = Array.isArray(params.sessionId) ? params.sessionId[0] : params.sessionId;
  const sessionId = sessionIdParam ? Number(sessionIdParam) : NaN;
  const hasValidSessionId = Number.isInteger(sessionId) && sessionId > 0;
  const [session, setSession] = useState<ReceptionistSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadedSessionId, setLoadedSessionId] = useState<number | null>(null);
  const [action, setAction] = useState<'next' | 'end' | null>(null);
  const [loadingError, setLoadingError] = useState('');

  const loadSession = useCallback(async () => {
    try {
      const result = await getReceptionistSession(sessionId);
      setSession(result);
      setLoadingError('');
    } catch (error: any) {
      setLoadingError(getErrorMessage(error));
    } finally {
      setLoadedSessionId(sessionId);
      setIsLoading(false);
    }
  }, [sessionId]);

  const loadSessionFromEffect = useEffectEvent(() => {
    if (hasValidSessionId) void loadSession();
  });

  useEffect(() => {
    loadSessionFromEffect();
  }, [hasValidSessionId, sessionId]);

  const handleNext = async () => {
    if (!session) return;
    setAction('next');
    try {
      setSession(await advanceReceptionistQueue(session.id));
    } catch (error: any) {
      Alert.alert('Could not advance queue', getErrorMessage(error));
    } finally {
      setAction(null);
    }
  };

  const handleEnd = async () => {
    if (!session) return;
    setAction('end');
    try {
      await endReceptionistSession(session.id);
      Alert.alert('Session ended', 'The session has been completed.', [
        { text: 'OK', onPress: () => router.replace('/(receptionist)/dashboard') },
      ]);
    } catch (error: any) {
      Alert.alert('Could not end session', getErrorMessage(error));
    } finally {
      setAction(null);
    }
  };

  if (!hasValidSessionId) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-slate-50 p-6">
        <Text className="text-center text-base text-red-700">Session ID is missing or invalid.</Text>
        <Pressable onPress={() => router.replace('/(receptionist)/dashboard')} className="rounded-xl bg-blue-600 px-5 py-3">
          <Text className="font-semibold text-white">Back to dashboard</Text>
        </Pressable>
      </View>
    );
  }

  if (isLoading || loadedSessionId !== sessionId) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="mt-3 text-slate-500">Loading session…</Text>
      </View>
    );
  }

  if (loadingError || !session) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-slate-50 p-6">
        <Text className="text-center text-base text-red-700">{loadingError || 'Session not found.'}</Text>
        <Pressable onPress={() => router.replace('/(receptionist)/dashboard')} className="rounded-xl bg-blue-600 px-5 py-3">
          <Text className="font-semibold text-white">Back to dashboard</Text>
        </Pressable>
      </View>
    );
  }

  const isRunning = session.status === 'RUNNING';
  const isAtCapacity = session.currentNumber >= session.maxPatients;

  return (
    <ScrollView className="flex-1 bg-slate-50" contentContainerClassName="flex-grow justify-center p-5">
      <View className="gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <View className="items-center">
          <Text className="text-center text-sm font-semibold uppercase tracking-wide text-blue-700">
            {session.medicalCenterName}
          </Text>
          <Text className="mt-2 text-2xl font-bold text-slate-900">Session queue</Text>
          <Text className="mt-1 text-sm text-slate-500">Doctor: {session.doctorName || '—'}</Text>
        </View>

        <View className="items-center rounded-2xl bg-blue-50 px-5 py-8">
          <Text className="text-sm font-semibold uppercase tracking-widest text-blue-700">
            Current number
          </Text>
          <Text accessibilityLiveRegion="polite" className="mt-2 text-7xl font-black text-blue-700">
            {session.currentNumber}
          </Text>
          <Text className="mt-2 text-sm text-slate-600">of {session.maxPatients}</Text>
        </View>

        <View className="items-center">
          <View className={`rounded-full px-4 py-2 ${isRunning ? 'bg-emerald-100' : session.status === 'COMPLETED' ? 'bg-slate-200' : 'bg-amber-100'}`}>
            <Text className={`font-bold ${isRunning ? 'text-emerald-800' : session.status === 'COMPLETED' ? 'text-slate-700' : 'text-amber-800'}`}>
              {session.status}
            </Text>
          </View>
          {!!session.startedAt && (
            <Text className="mt-3 text-xs text-slate-500">Started at {new Date(session.startedAt).toLocaleTimeString()}</Text>
          )}
        </View>

        {isRunning ? (
          <View className="flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleNext()}
              disabled={action != null || isAtCapacity}
              className={`flex-[2] items-center rounded-xl bg-blue-600 py-4 ${action != null || isAtCapacity ? 'opacity-50' : ''}`}
            >
              <Text className="text-base font-bold text-white">
                {action === 'next' ? 'Updating…' : isAtCapacity ? 'Queue complete' : 'Next patient'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleEnd()}
              disabled={action != null}
              className={`flex-1 items-center rounded-xl bg-red-50 py-4 ${action != null ? 'opacity-50' : ''}`}
            >
              <Text className="text-base font-bold text-red-700">
                {action === 'end' ? 'Ending…' : 'End session'}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center gap-3">
            <Text className="text-center text-sm text-slate-600">
              {session.status === 'COMPLETED' ? 'This session is complete.' : 'This session is not running.'}
            </Text>
            <Pressable onPress={() => router.replace('/(receptionist)/dashboard')} className="rounded-xl bg-slate-100 px-5 py-3">
              <Text className="font-semibold text-slate-700">Back to dashboard</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default QueueManager;
