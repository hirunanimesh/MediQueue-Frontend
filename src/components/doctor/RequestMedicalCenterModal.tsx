import React, { useEffect, useEffectEvent, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getRequestableMedicalCenters, requestMedicalCenter } from '@/api/doctor';
import type { RequestableMedicalCenter } from '@/types/doctorRequest.types';

interface RequestMedicalCenterModalProps {
  visible: boolean;
  onClose: () => void;
  onRequestSent: () => void;
}

const getErrorMessage = (error: any): string =>
  error?.response?.data?.message || error?.message || 'Please try again.';

export const RequestMedicalCenterModal = ({
  visible,
  onClose,
  onRequestSent,
}: RequestMedicalCenterModalProps) => {
  const [centers, setCenters] = useState<RequestableMedicalCenter[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCenterId, setSelectedCenterId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');

  const loadCentersFromEffect = useEffectEvent((isActive: () => boolean) => {
    setIsLoading(true);
    setLoadError('');
    setSearch('');
    setSelectedCenterId(null);

    getRequestableMedicalCenters()
      .then((result) => {
        if (isActive()) setCenters(result);
      })
      .catch((error) => {
        if (isActive()) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (isActive()) setIsLoading(false);
      });
  });

  useEffect(() => {
    if (!visible) return undefined;

    let isActive = true;
    loadCentersFromEffect(() => isActive);

    return () => {
      isActive = false;
    };
  }, [visible]);

  const filteredCenters = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return centers;
    return centers.filter((center) =>
      `${center.name} ${center.address ?? ''} ${center.id}`.toLocaleLowerCase().includes(query),
    );
  }, [centers, search]);

  const handleSubmit = async () => {
    if (selectedCenterId == null) {
      Alert.alert('Choose a medical center', 'Select a center before sending your request.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestMedicalCenter(selectedCenterId);
      Alert.alert('Request sent', 'Your request was sent to the medical center owner.');
      onClose();
      onRequestSent();
    } catch (error: any) {
      Alert.alert('Could not send request', getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-center bg-black/50 p-4">
        <View className="max-h-[85%] rounded-2xl bg-white p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <View className="mr-3 flex-1">
              <Text className="text-xl font-bold text-slate-900">Request a medical center</Text>
              <Text className="mt-1 text-sm text-slate-500">
                Choose a center to ask its owner for access.
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
              <Text className="px-2 py-1 text-xl font-bold text-slate-400">✕</Text>
            </Pressable>
          </View>

          <TextInput
            accessibilityLabel="Search medical centers"
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, address, or ID"
            className="mb-3 rounded-xl border border-slate-300 px-3 py-3 text-slate-900"
            autoCapitalize="none"
          />

          <View className="mb-3 overflow-hidden rounded-xl border border-slate-200">
            {isLoading ? (
              <View className="items-center py-8">
                <ActivityIndicator color="#2563eb" />
                <Text className="mt-2 text-sm text-slate-500">Loading centers…</Text>
              </View>
            ) : loadError ? (
              <View className="p-4">
                <Text className="text-sm text-red-600">{loadError}</Text>
              </View>
            ) : (
              <ScrollView className="max-h-64" keyboardShouldPersistTaps="handled">
                {filteredCenters.map((center) => {
                  const isSelected = selectedCenterId === center.id;
                  return (
                    <Pressable
                      key={center.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setSelectedCenterId(center.id)}
                      className={`border-b border-slate-100 px-4 py-3 ${isSelected ? 'bg-blue-50' : 'bg-white'}`}
                    >
                      <View className="flex-row items-center justify-between">
                        <Text className={`flex-1 font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-800'}`}>
                          {center.name || 'Unnamed medical center'}
                        </Text>
                        <Text className="ml-3 text-xs text-slate-400">#{center.id}</Text>
                      </View>
                      {!!center.address && (
                        <Text className="mt-1 text-sm text-slate-500">{center.address}</Text>
                      )}
                    </Pressable>
                  );
                })}
                {filteredCenters.length === 0 && (
                  <Text className="px-4 py-6 text-center text-sm text-slate-500">
                    {centers.length ? 'No centers match your search.' : 'No requestable centers found.'}
                  </Text>
                )}
              </ScrollView>
            )}
          </View>

          <View className="flex-row gap-3">
            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              className="flex-1 items-center rounded-xl bg-slate-100 py-3"
            >
              <Text className="font-semibold text-slate-700">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSubmit}
              disabled={isLoading || !!loadError || isSubmitting || selectedCenterId == null}
              className={`flex-1 items-center rounded-xl bg-blue-600 py-3 ${isLoading || !!loadError || isSubmitting || selectedCenterId == null ? 'opacity-50' : ''}`}
            >
              <Text className="font-semibold text-white">
                {isSubmitting ? 'Sending…' : 'Send request'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
