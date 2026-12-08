import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { useRouter } from 'expo-router';

import { getAllMedicalCenters } from '@/api/medicalCenter';
import { useAuth } from '@/hooks/useAuth';
import { roleDashboardRoute } from '@/navigation/RoleRouter';
import type { DoctorOwnedMedicalCentersResponse } from '@/types/medicalCenter.types';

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
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [loadError, setLoadError] = useState('');
  const mapRef = useRef<MapView>(null);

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

  useEffect(() => {
    if (explorerVisible) void loadCenters();
  }, [explorerVisible]);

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
      <View className="flex-1 px-5 pt-8">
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

        <Pressable onPress={handleLogout} className="mt-auto mb-5 self-start rounded-md bg-red-600 px-4 py-2">
          <Text className="font-semibold text-white">Logout</Text>
        </Pressable>
      </View>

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
    </SafeAreaView>
  );
};

export default PatientDashboard;
