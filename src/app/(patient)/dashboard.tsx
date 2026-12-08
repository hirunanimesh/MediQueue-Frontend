import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  SafeAreaView,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useRouter } from 'expo-router';

import { getAllMedicalCenters } from '@/api/medicalCenter';
import { bookSession, getPatientBookings, getUpcomingSessionsByMedicalCenter } from '@/api/session';
import { useAuth } from '@/hooks/useAuth';
import { roleDashboardRoute } from '@/navigation/RoleRouter';
import type { DoctorOwnedMedicalCentersResponse } from '@/types/medicalCenter.types';
import type { PatientBooking, UpcomingSession } from '@/types/session.types';

const DEFAULT_REGION: Region = {
  latitude: 6.9271,
  longitude: 79.8612,
  latitudeDelta: 4.5,
  longitudeDelta: 4.5,
};

const PatientDashboard = () => {
  const router = useRouter();
  const { logout } = useAuth();
  const [explorerVisible, setExplorerVisible] = useState(false);
  const [centers, setCenters] = useState<DoctorOwnedMedicalCentersResponse[]>([]);
  const [selectedCenter, setSelectedCenter] = useState<DoctorOwnedMedicalCentersResponse | null>(null);
  const [sessionsVisible, setSessionsVisible] = useState(false);
  const [upcomingSessions, setUpcomingSessions] = useState<UpcomingSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSessionId, setBookingSessionId] = useState<number | null>(null);
  const [bookedSessionNumbers, setBookedSessionNumbers] = useState<Record<number, number>>({});
  const [patientBookings, setPatientBookings] = useState<PatientBooking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [loadError, setLoadError] = useState('');
  const mapRef = useRef<MapView>(null);

  const loadPatientBookings = async () => {
    setLoadingBookings(true);
    setBookingsError('');
    try {
      const response = await getPatientBookings();
      setPatientBookings(Array.isArray(response) ? response : response.data ?? []);
    } catch {
      setBookingsError('Could not load your bookings. Check your connection and try again.');
    } finally {
      setLoadingBookings(false);
    }
  };

  const loadCenters = async () => {
    setLoadingCenters(true);
    setLoadError('');
    try {
      const response = await getAllMedicalCenters();
      setCenters(Array.isArray(response) ? response : response.data ?? []);
      setSelectedCenter(null);
    } catch {
      setLoadError('Could not load medical centers. Check your connection and try again.');
    } finally {
      setLoadingCenters(false);
    }
  };

  const loadUpcomingSessions = async (medicalCenterId: number) => {
    setLoadingSessions(true);
    setSessionsError('');
    setUpcomingSessions([]);
    try {
      const response = await getUpcomingSessionsByMedicalCenter(medicalCenterId);
      setUpcomingSessions(Array.isArray(response) ? response : response.data ?? []);
    } catch {
      setSessionsError('Could not load sessions. Check your connection and try again.');
    } finally {
      setLoadingSessions(false);
    }
  };

  const openSessionList = () => {
    if (!selectedCenter) return;
    setBookingError('');
    setSessionsVisible(true);
    void loadUpcomingSessions(selectedCenter.id);
  };

  const handleBookSession = async (sessionId: number) => {
    setBookingSessionId(sessionId);
    setBookingError('');
    try {
      const response = await bookSession(sessionId);
      const booking = response.data;
      setPatientBookings((current) => [booking, ...current.filter((item) => item.id !== booking.id)]);
      setBookingsError('');
      void loadPatientBookings();
      setBookedSessionNumbers((current) => ({ ...current, [sessionId]: booking.number }));
      setUpcomingSessions((current) =>
        current.map((session) =>
          session.id === sessionId
            ? { ...session, bookedCount: session.bookedCount + 1 }
            : session,
        ),
      );
    } catch {
      setBookingError('Could not book this session. You may already have a booking or the session may be full.');
    } finally {
      setBookingSessionId(null);
    }
  };

  useEffect(() => {
    if (explorerVisible) void loadCenters();
  }, [explorerVisible]);

  useEffect(() => {
    void loadPatientBookings();
  }, []);

  const validCenters = centers.filter(
    (center) =>
      typeof center.latitude === 'number' &&
      Number.isFinite(center.latitude) &&
      typeof center.longitude === 'number' &&
      Number.isFinite(center.longitude),
  );

  useEffect(() => {
    if (validCenters.length > 1) {
      mapRef.current?.fitToCoordinates(
        validCenters.map((center) => ({
          latitude: center.latitude as number,
          longitude: center.longitude as number,
        })),
        { edgePadding: { top: 80, right: 50, bottom: 220, left: 50 }, animated: true },
      );
    } else if (validCenters.length === 1) {
      mapRef.current?.animateToRegion(
        {
          latitude: validCenters[0].latitude as number,
          longitude: validCenters[0].longitude as number,
          latitudeDelta: 0.06,
          longitudeDelta: 0.06,
        },
        400,
      );
    }
  }, [centers]);

  const handleLogout = async () => {
    try {
      await logout();
      router.replace(roleDashboardRoute(null));
    } catch {
      // ignore errors on logout
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView className="flex-1 px-5 pt-8" contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}>
        <Text className="text-2xl font-bold text-slate-900">Patient Dashboard</Text>
        <Text className="mt-1 text-sm text-slate-500">Find care near you</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => setExplorerVisible(true)}
          className="mt-8 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
        >
          <View className="flex-row items-center">
            <View className="mr-4 h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
              <Text className="text-2xl">📍</Text>
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-slate-900">Explore medical centers</Text>
              <Text className="mt-1 text-sm text-slate-500">See all available centers on a map</Text>
            </View>
            <Text className="text-2xl text-blue-600">›</Text>
          </View>
        </Pressable>

        <View className="mt-8">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-slate-900">Your booked sessions</Text>
            <Pressable
              onPress={() => void loadPatientBookings()}
              disabled={loadingBookings}
              accessibilityRole="button"
              accessibilityLabel="Refresh your booked sessions"
              className="rounded-lg px-3 py-2"
            >
              <Text className="font-semibold text-blue-700">Refresh</Text>
            </Pressable>
          </View>

          {loadingBookings ? (
            <View className="items-center rounded-2xl border border-slate-200 bg-white p-5">
              <ActivityIndicator color="#2563eb" />
              <Text className="mt-2 text-sm text-slate-500">Loading your bookings…</Text>
            </View>
          ) : bookingsError ? (
            <View className="rounded-2xl border border-red-100 bg-white p-4">
              <Text className="text-sm text-red-700">{bookingsError}</Text>
              <Pressable onPress={() => void loadPatientBookings()} className="mt-3 self-start">
                <Text className="font-semibold text-blue-700">Try again</Text>
              </Pressable>
            </View>
          ) : patientBookings.length === 0 ? (
            <View className="rounded-2xl border border-slate-200 bg-white p-5">
              <Text className="text-sm text-slate-500">You haven’t booked any sessions yet.</Text>
            </View>
          ) : (
            <View className="gap-3">
              {patientBookings.map((booking) => (
                <View key={booking.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <View className="flex-row items-start justify-between">
                    <Text className="flex-1 pr-2 text-base font-bold text-slate-900">
                      {booking.medicalCenterName}
                    </Text>
                    <Text className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                      #{booking.number}
                    </Text>
                  </View>
                  <Text className="mt-2 text-sm text-slate-700">
                    {new Date(`${booking.sessionDate}T00:00:00`).toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                  <Text className="mt-1 text-sm text-slate-500">
                    {booking.startTime.slice(0, 5)} – {booking.endTime.slice(0, 5)} · Dr. {booking.doctorName}
                  </Text>
                  <Text className="mt-2 text-xs font-semibold text-slate-500">{booking.status}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <Pressable onPress={handleLogout} className="mb-5 mt-8 self-start rounded-md bg-red-600 px-4 py-2">
          <Text className="font-semibold text-white">Logout</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={explorerVisible}
        animationType="slide"
        onRequestClose={() => setExplorerVisible(false)}
      >
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center justify-between border-b border-slate-200 px-4 py-3">
            <View>
              <Text className="text-lg font-bold text-slate-900">Explore medical centers</Text>
              <Text className="mt-0.5 text-xs text-slate-500">
                {loadingCenters ? 'Finding centers…' : `${validCenters.length} centers on the map`}
              </Text>
            </View>
            <Pressable
              onPress={() => setExplorerVisible(false)}
              accessibilityRole="button"
              accessibilityLabel="Close medical center map"
            >
              <Text className="px-2 py-1 text-xl text-slate-500">✕</Text>
            </Pressable>
          </View>

          <View className="flex-1">
            <MapView ref={mapRef} style={{ flex: 1 }} initialRegion={DEFAULT_REGION}>
              {validCenters.map((center) => (
                <Marker
                  key={center.id}
                  coordinate={{ latitude: center.latitude as number, longitude: center.longitude as number }}
                  title={center.name}
                  description={center.address}
                  onPress={() => setSelectedCenter(center)}
                />
              ))}
            </MapView>

            {loadingCenters && (
              <View className="absolute inset-0 items-center justify-center bg-white/75">
                <ActivityIndicator size="large" color="#2563eb" />
                <Text className="mt-3 text-sm text-slate-600">Loading medical centers…</Text>
              </View>
            )}

            {!loadingCenters && loadError ? (
              <View className="absolute inset-0 items-center justify-center bg-white/95 px-8">
                <Text className="text-center text-base font-semibold text-slate-800">{loadError}</Text>
                <Pressable onPress={() => void loadCenters()} className="mt-4 rounded-xl bg-blue-600 px-5 py-3">
                  <Text className="font-semibold text-white">Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {!loadingCenters && !loadError && centers.length === 0 ? (
              <View className="absolute inset-0 items-center justify-center bg-white/90 px-8">
                <Text className="text-center text-base font-semibold text-slate-800">No medical centers found</Text>
                <Text className="mt-2 text-center text-sm text-slate-500">Check back later for nearby care.</Text>
              </View>
            ) : null}

            {!loadingCenters && !loadError && centers.length > 0 && validCenters.length === 0 ? (
              <View className="absolute inset-0 items-center justify-center bg-white/90 px-8">
                <Text className="text-center text-base font-semibold text-slate-800">Locations unavailable</Text>
                <Text className="mt-2 text-center text-sm text-slate-500">
                  These medical centers do not have map coordinates yet.
                </Text>
              </View>
            ) : null}

            {selectedCenter && (
              <View className="absolute bottom-8 left-4 right-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-base font-bold text-slate-900">{selectedCenter.name}</Text>
                    <Text className="mt-1 text-sm text-slate-600">{selectedCenter.address}</Text>
                    {(selectedCenter.opensAt || selectedCenter.closesAt) && (
                      <Text className="mt-2 text-xs text-slate-500">
                        Hours: {selectedCenter.opensAt ?? '—'} – {selectedCenter.closesAt ?? '—'}
                      </Text>
                    )}
                    <Pressable
                      onPress={openSessionList}
                      className="mt-3 self-start rounded-xl bg-blue-600 px-4 py-2.5"
                      accessibilityRole="button"
                    >
                      <Text className="font-semibold text-white">Book a session</Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => setSelectedCenter(null)} accessibilityLabel="Close center details">
                    <Text className="px-1 text-lg text-slate-400">✕</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={sessionsVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSessionsVisible(false)}
      >
        <SafeAreaView className="flex-1 bg-slate-50">
          <View className="flex-row items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-bold text-slate-900">Upcoming sessions</Text>
              <Text className="mt-0.5 text-xs text-slate-500" numberOfLines={1}>
                {selectedCenter?.name}
              </Text>
            </View>
            <Pressable
              onPress={() => setSessionsVisible(false)}
              accessibilityRole="button"
              accessibilityLabel="Close upcoming sessions"
            >
              <Text className="px-2 py-1 text-xl text-slate-500">✕</Text>
            </Pressable>
          </View>

          {loadingSessions ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color="#2563eb" />
              <Text className="mt-3 text-sm text-slate-600">Loading upcoming sessions…</Text>
            </View>
          ) : sessionsError ? (
            <View className="flex-1 items-center justify-center px-8">
              <Text className="text-center text-sm text-slate-600">{sessionsError}</Text>
              {selectedCenter && (
                <Pressable
                  onPress={() => void loadUpcomingSessions(selectedCenter.id)}
                  className="mt-4 rounded-xl bg-blue-600 px-5 py-3"
                >
                  <Text className="font-semibold text-white">Try again</Text>
                </Pressable>
              )}
            </View>
          ) : upcomingSessions.length === 0 ? (
            <View className="flex-1 items-center justify-center px-8">
              <Text className="text-center text-base font-semibold text-slate-800">No upcoming sessions</Text>
              <Text className="mt-2 text-center text-sm text-slate-500">
                This medical center has no sessions available to book right now.
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              {!!bookingError && (
                <Text className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{bookingError}</Text>
              )}
              {upcomingSessions.map((session) => {
                const remaining = Math.max(0, session.maxPatients - session.bookedCount);
                const bookingNumber = bookedSessionNumbers[session.id];
                return (
                  <View key={session.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <Text className="text-base font-bold text-slate-900">
                      {new Date(`${session.sessionDate}T00:00:00`).toLocaleDateString(undefined, {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                    <Text className="mt-1 text-sm text-slate-600">
                      {session.startTime.slice(0, 5)} – {session.endTime.slice(0, 5)}
                    </Text>
                    <View className="mt-3 flex-row items-center justify-between border-t border-slate-100 pt-3">
                      <Text className="text-xs text-slate-500">
                        {session.bookedCount}/{session.maxPatients} booked
                      </Text>
                      <Text className={`text-xs font-semibold ${remaining > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                        {remaining > 0 ? `${remaining} spots available` : 'Full'}
                      </Text>
                    </View>
                    {bookingNumber != null ? (
                      <View className="mt-3 rounded-xl bg-emerald-50 px-4 py-3">
                        <Text className="text-center font-semibold text-emerald-800">
                          Booked · Your number is {bookingNumber}
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => void handleBookSession(session.id)}
                        disabled={remaining === 0 || bookingSessionId !== null}
                        className={`mt-3 items-center rounded-xl px-4 py-3 ${remaining === 0 || bookingSessionId !== null ? 'bg-slate-300' : 'bg-blue-600'}`}
                        accessibilityRole="button"
                      >
                        {bookingSessionId === session.id ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <Text className="font-semibold text-white">
                            {remaining === 0 ? 'Session full' : 'Book this session'}
                          </Text>
                        )}
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

export default PatientDashboard;
