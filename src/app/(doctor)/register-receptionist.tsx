import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { registerReceptionist } from '@/api/auth';
import { getAssignedMedicalCenters, getOwnedMedicalCenters } from '@/api/medicalCenter';
import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Role } from '@/constants/roles';
import { useAuth } from '@/hooks/useAuth';
import { roleDashboardRoute } from '@/navigation/RoleRouter';
import type { DoctorOwnedMedicalCentersResponse, StandardResponse } from '@/types/medicalCenter.types';
import { receptionistRegistrationSchema } from '@/utils/validators';

type ReceptionistRegistrationForm = {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  medicalCenterIds: number[];
};

const extractCenters = (
  response:
    | DoctorOwnedMedicalCentersResponse[]
    | StandardResponse<DoctorOwnedMedicalCentersResponse[]>,
): DoctorOwnedMedicalCentersResponse[] => {
  if (Array.isArray(response)) return response;
  return Array.isArray(response.data) ? response.data : [];
};

const RegisterReceptionistScreen = () => {
  const router = useRouter();
  const { role, isHydrating } = useAuth();
  const [medicalCenters, setMedicalCenters] = useState<DoctorOwnedMedicalCentersResponse[]>([]);
  const [isLoadingCenters, setIsLoadingCenters] = useState(true);
  const [medicalCenterLoadError, setMedicalCenterLoadError] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReceptionistRegistrationForm>({
    resolver: zodResolver(receptionistRegistrationSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      phoneNumber: '',
      medicalCenterIds: [],
    },
  });

  useEffect(() => {
    if (!isHydrating && role !== Role.DOCTOR) {
      router.replace(roleDashboardRoute(role));
    }
  }, [isHydrating, role, router]);

  useEffect(() => {
    if (isHydrating || role !== Role.DOCTOR) return undefined;

    let isActive = true;

    Promise.allSettled([getOwnedMedicalCenters(), getAssignedMedicalCenters()])
      .then(([ownedResult, assignedResult]) => {
        if (!isActive) return;

        const owned = ownedResult.status === 'fulfilled' ? extractCenters(ownedResult.value) : [];
        const assigned = assignedResult.status === 'fulfilled' ? extractCenters(assignedResult.value) : [];
        const centersById = new Map<number, DoctorOwnedMedicalCentersResponse>();
        [...owned, ...assigned].forEach((center) => centersById.set(center.id, center));
        setMedicalCenters(Array.from(centersById.values()));

        if (ownedResult.status === 'rejected' || assignedResult.status === 'rejected') {
          setMedicalCenterLoadError('Some medical centers could not be loaded. Try again later.');
        } else {
          setMedicalCenterLoadError('');
        }
      })
      .finally(() => {
        if (isActive) setIsLoadingCenters(false);
      });

    return () => {
      isActive = false;
    };
  }, [isHydrating, role]);

  const onSubmit = async (values: ReceptionistRegistrationForm) => {
    try {
      await registerReceptionist({
        register: {
          username: values.username,
          email: values.email,
          password: values.password,
          role: Role.RECEPTIONIST,
        },
        firstName: values.firstName,
        lastName: values.lastName,
        phoneNumber: values.phoneNumber,
        medicalCenterIds: values.medicalCenterIds,
      });

      Alert.alert('Success', 'Receptionist account created.', [
        { text: 'OK', onPress: () => router.replace('/(doctor)/dashboard') },
      ]);
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        error?.message ||
        'An error occurred while registering the receptionist.';
      Alert.alert('Registration Failed', errorMsg);
    }
  };

  if (isHydrating || role !== Role.DOCTOR) {
    return null;
  }

  return (
    <ScrollView
      className="flex-1 bg-slate-50"
      contentContainerClassName="px-5 py-10"
      keyboardShouldPersistTaps="handled"
    >
      <Card>
        <View className="gap-4">
          <Text className="text-2xl font-bold text-slate-900">
            Register Receptionist
          </Text>
          <Text className="text-sm text-slate-500">
            Create a receptionist account to help manage your medical centers.
          </Text>
        </View>

        <View className="mt-6 gap-3">
          <Controller
            control={control}
            name="username"
            render={({ field }) => (
              <Input
                label="Username"
                placeholder="e.g. receptionist01"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.username?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <Input
                label="Email"
                placeholder="e.g. recep@example.com"
                value={field.value}
                keyboardType="email-address"
                onChangeText={field.onChange}
                error={errors.email?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <Input
                label="Password"
                placeholder="Enter a secure password"
                value={field.value}
                secureTextEntry
                onChangeText={field.onChange}
                error={errors.password?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="firstName"
            render={({ field }) => (
              <Input
                label="First Name"
                placeholder="e.g. John"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.firstName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="lastName"
            render={({ field }) => (
              <Input
                label="Last Name"
                placeholder="e.g. Doe"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.lastName?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="phoneNumber"
            render={({ field }) => (
              <Input
                label="Phone Number"
                placeholder="e.g. 0771234567"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.phoneNumber?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="medicalCenterIds"
            render={({ field }) => (
              <View className="gap-2">
                <View>
                  <Text className="text-sm font-medium text-slate-900">Medical centers</Text>
                  <Text className="mt-1 text-xs text-slate-500">
                    Select one or more centers this receptionist will manage.
                  </Text>
                </View>

                {isLoadingCenters ? (
                  <View className="items-center rounded-xl border border-slate-200 bg-slate-50 py-5">
                    <ActivityIndicator color="#2563eb" />
                    <Text className="mt-2 text-sm text-slate-500">Loading your medical centers…</Text>
                  </View>
                ) : medicalCenterLoadError && medicalCenters.length === 0 ? (
                  <Text className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    {medicalCenterLoadError}
                  </Text>
                ) : medicalCenters.length === 0 ? (
                  <Text className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                    Create or join a medical center before registering a receptionist.
                  </Text>
                ) : (
                  <View className="gap-2">
                    {!!medicalCenterLoadError && (
                      <Text className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                        {medicalCenterLoadError}
                      </Text>
                    )}
                    {medicalCenters.map((center) => {
                      const isSelected = field.value.includes(center.id);
                      return (
                        <Pressable
                          key={center.id}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: isSelected }}
                          onPress={() => {
                            const nextValue = isSelected
                              ? field.value.filter((id) => id !== center.id)
                              : [...field.value, center.id];
                            field.onChange(nextValue);
                          }}
                          className={`flex-row items-center justify-between rounded-xl border px-4 py-3 ${isSelected ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white'}`}
                        >
                          <View className="mr-3 flex-1">
                            <Text className="font-semibold text-slate-900">{center.name}</Text>
                            {!!center.address && (
                              <Text className="mt-1 text-xs text-slate-500">{center.address}</Text>
                            )}
                          </View>
                          <View className={`h-5 w-5 items-center justify-center rounded border ${isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'}`}>
                            {isSelected && <Text className="text-xs font-bold text-white">✓</Text>}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {!!errors.medicalCenterIds?.message && (
                  <Text className="text-xs text-red-600">{errors.medicalCenterIds.message}</Text>
                )}
              </View>
            )}
          />

          <View className="mt-3 gap-3">
            <Pressable
              onPress={() => { void handleSubmit(onSubmit)(); }}
              disabled={isSubmitting}
              className={`w-full items-center rounded-2xl bg-blue-600 px-4 py-4 ${
                isSubmitting ? 'opacity-60' : ''
              }`}
            >
              <Text className="text-base font-semibold text-white">
                {isSubmitting ? 'Submitting...' : 'Register Receptionist'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.back()}
              className="items-center rounded-2xl border border-slate-200 bg-white px-4 py-4"
            >
              <Text className="text-base font-semibold text-slate-700">
                Back to Dashboard
              </Text>
            </Pressable>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
};

export default RegisterReceptionistScreen;
