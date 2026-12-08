import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { Marker, UrlTile, type Region } from 'react-native-maps';

type Coordinates = { latitude: number; longitude: number };
export type MapLocation = Coordinates & { address?: string };
type SearchResult = MapLocation & { label: string };

interface OpenStreetMapPickerProps {
  visible: boolean;
  initialLocation?: Coordinates;
  onClose: () => void;
  onSelect: (location: MapLocation) => void;
}

const DEFAULT_LOCATION: Coordinates = { latitude: 6.9271, longitude: 79.8612 };
const MAPTILER_API_KEY = process.env.EXPO_PUBLIC_MAPTILER_API_KEY?.trim();
const toRegion = (point: Coordinates): Region => ({
  ...point,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
});

/** Reusable OpenStreetMap location search and pin picker. */
export const OpenStreetMapPicker = ({
  visible,
  initialLocation,
  onClose,
  onSelect,
}: OpenStreetMapPickerProps) => {
  const [pin, setPin] = useState<Coordinates>(initialLocation ?? DEFAULT_LOCATION);
  const [region, setRegion] = useState<Region>(toRegion(initialLocation ?? DEFAULT_LOCATION));
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (!visible) return;
    const start = initialLocation ?? DEFAULT_LOCATION;
    setPin(start);
    setRegion(toRegion(start));
    setQuery('');
    setResults([]);
    setSearchError('');
  }, [visible, initialLocation?.latitude, initialLocation?.longitude]);

  const searchPlaces = async () => {
    const term = query.trim();
    if (!term) return;
    if (!MAPTILER_API_KEY) {
      setSearchError('Add EXPO_PUBLIC_MAPTILER_API_KEY to your .env file to enable map search.');
      return;
    }
    setIsSearching(true);
    setSearchError('');
    setResults([]);
    try {
      const response = await fetch(
        `https://api.maptiler.com/geocoding/${encodeURIComponent(term)}.json?key=${encodeURIComponent(MAPTILER_API_KEY)}&limit=5&language=en&country=lk`,
      );
      if (!response.ok) throw new Error('Search unavailable');
      const data = (await response.json()) as {
        features?: Array<{ center: [number, number]; place_name: string }>;
      };
      const places = (data.features ?? []).map((item) => ({
        longitude: item.center[0],
        latitude: item.center[1],
        address: item.place_name,
        label: item.place_name,
      }));
      setResults(places);
      if (!places.length) setSearchError('No places found. Try a nearby landmark or address.');
    } catch {
      setSearchError('Could not search right now. Check your connection and try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const chooseResult = (place: SearchResult) => {
    const point = { latitude: place.latitude, longitude: place.longitude };
    setPin(point);
    setRegion(toRegion(point));
    setResults([]);
    setQuery(place.label);
    setSearchError('');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-white">
        <View className="flex-row items-center justify-between border-b border-slate-200 px-4 py-3">
          <View>
            <Text className="text-lg font-bold text-slate-900">Choose a location</Text>
            <Text className="text-xs text-slate-500">Search for a place or tap the map</Text>
          </View>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close map picker">
            <Text className="px-2 py-1 text-xl text-slate-500">✕</Text>
          </Pressable>
        </View>

        <View className="z-10 bg-white px-4 py-3">
          <View className="flex-row gap-2">
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void searchPlaces()}
              returnKeyType="search"
              placeholder="Search an address or landmark"
              accessibilityLabel="Search for a map location"
              className="h-12 flex-1 rounded-xl border border-slate-300 px-3 text-slate-900"
            />
            <Pressable
              onPress={() => void searchPlaces()}
              disabled={isSearching || !MAPTILER_API_KEY}
              className="h-12 min-w-20 items-center justify-center rounded-xl bg-blue-600 px-4"
            >
              {isSearching ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="font-semibold text-white">Search</Text>
              )}
            </Pressable>
          </View>
          {!!searchError && <Text className="mt-2 text-sm text-amber-700">{searchError}</Text>}
          {results.length > 0 && (
            <View className="mt-2 max-h-48 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {results.map((result, index) => (
                <Pressable
                  key={`${result.latitude}-${result.longitude}-${index}`}
                  onPress={() => chooseResult(result)}
                  className="border-b border-slate-100 px-3 py-2.5"
                >
                  <Text numberOfLines={2} className="text-sm text-slate-800">
                    {result.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View className="flex-1">
          <MapView
            style={{ flex: 1 }}
            mapType="none"
            region={region}
            onRegionChangeComplete={setRegion}
            onPress={(event) => {
              setPin(event.nativeEvent.coordinate);
              setQuery('');
            }}
            accessibilityLabel="OpenStreetMap location picker"
          >
            {MAPTILER_API_KEY ? (
              <UrlTile
                urlTemplate={`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${encodeURIComponent(MAPTILER_API_KEY)}`}
                maximumZ={19}
                tileSize={256}
                shouldReplaceMapContent
              />
            ) : null}
            <Marker
              coordinate={pin}
              title="Medical center location"
              draggable
              onDragEnd={(event) => {
                setPin(event.nativeEvent.coordinate);
                setQuery('');
              }}
            />
          </MapView>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="MapTiler and OpenStreetMap attribution"
            onPress={() => void Linking.openURL('https://www.maptiler.com/copyright/')}
            className="absolute bottom-2 left-2 rounded bg-white/90 px-2 py-1"
          >
            <Text className="text-[10px] text-slate-700">MapTiler · © OpenStreetMap contributors</Text>
          </Pressable>
          {!MAPTILER_API_KEY && (
            <View className="absolute inset-0 items-center justify-center bg-white/90 px-8">
              <Text className="text-center text-base font-semibold text-slate-800">
                MapTiler needs an API key
              </Text>
              <Text className="mt-2 text-center text-sm text-slate-600">
                Add EXPO_PUBLIC_MAPTILER_API_KEY to your local .env file, then restart Expo.
              </Text>
            </View>
          )}
        </View>

        <View className="border-t border-slate-200 bg-white px-4 py-3">
          <Text className="mb-2 text-xs text-slate-600">
            {pin.latitude.toFixed(6)}, {pin.longitude.toFixed(6)}
          </Text>
          <Pressable
            onPress={() => onSelect({ ...pin, ...(query ? { address: query } : {}) })}
            className="h-12 items-center justify-center rounded-xl bg-blue-600"
          >
            <Text className="font-semibold text-white">Use this location</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
};
