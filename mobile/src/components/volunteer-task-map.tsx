import { Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { HeartHandshake, Store } from 'lucide-react-native';
import type { LatLng, VolunteerTask } from '@/api/types';
import { colors, radius, shadow } from '@/theme';

const DEFAULT_CENTER = { lat: 16.0678, lng: 108.2208 };
const WEB_MARKER_POSITIONS: { pickup: ViewStyle; dropoff: ViewStyle }[] = [
  { pickup: { left: '16%', top: '36%' }, dropoff: { left: '74%', top: '53%' } },
  { pickup: { left: '65%', top: '21%' }, dropoff: { left: '20%', top: '74%' } },
  { pickup: { left: '40%', top: '68%' }, dropoff: { left: '78%', top: '30%' } },
];

function hasLocation(location?: LatLng): location is LatLng {
  return !!location && Number.isFinite(location.lat) && Number.isFinite(location.lng);
}

type Props = {
  tasks: VolunteerTask[];
  selectedId?: string;
  currentLocation?: LatLng;
  onSelect?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
};

export function VolunteerTaskMap({ tasks, selectedId, currentLocation, onSelect, style }: Props) {
  if (Platform.OS === 'web') {
    return <WebTaskMap tasks={tasks} selectedId={selectedId} currentLocation={currentLocation} onSelect={onSelect} style={style} />;
  }

  const maps = require('react-native-maps') as typeof import('react-native-maps');
  const MapView = maps.default;
  const Marker = maps.Marker;
  const Polyline = maps.Polyline;
  const firstTask = tasks.find((task) => hasLocation(task.fromLocation) || hasLocation(task.toLocation));
  const center = hasLocation(currentLocation)
    ? currentLocation
    : hasLocation(firstTask?.fromLocation)
    ? firstTask.fromLocation
    : hasLocation(firstTask?.toLocation)
      ? firstTask.toLocation
      : DEFAULT_CENTER;
  const selectedTask = tasks.find((task) => task._id === selectedId);

  return (
    <View style={[styles.frame, style]}>
      <MapView
        style={StyleSheet.absoluteFillObject}
        initialRegion={{
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: 0.045,
          longitudeDelta: 0.045,
        }}
      >
        {tasks.flatMap((task) => {
          const markers = [];
          if (hasLocation(task.fromLocation)) {
            markers.push(
              <Marker
                key={`${task._id}-pickup`}
                coordinate={{ latitude: task.fromLocation.lat, longitude: task.fromLocation.lng }}
                title={`Điểm lấy đồ · ${task.store?.name ?? task.title}`}
                description={task.fromAddress ?? task.store?.address}
                onPress={() => onSelect?.(task._id)}
              >
                <View style={styles.pickupMarker}>
                  <Store size={18} color={colors.onPrimary} />
                </View>
              </Marker>,
            );
          }
          if (hasLocation(task.toLocation)) {
            markers.push(
              <Marker
                key={`${task._id}-dropoff`}
                coordinate={{ latitude: task.toLocation.lat, longitude: task.toLocation.lng }}
                title={`Điểm phát · ${task.toName ?? task.title}`}
                description={task.toAddress}
                onPress={() => onSelect?.(task._id)}
              >
                <View style={styles.dropoffMarker}>
                  <HeartHandshake size={18} color={colors.onPrimary} />
                </View>
              </Marker>,
            );
          }
          return markers;
        })}
        {hasLocation(currentLocation) ? (
          <Marker
            coordinate={{ latitude: currentLocation.lat, longitude: currentLocation.lng }}
            title="Vị trí của bạn"
          >
            <View style={styles.currentMarker} />
          </Marker>
        ) : null}
        {selectedTask && hasLocation(selectedTask.fromLocation) && hasLocation(selectedTask.toLocation) ? (
          <Polyline
            coordinates={[
              ...(hasLocation(currentLocation)
                ? [{ latitude: currentLocation.lat, longitude: currentLocation.lng }]
                : []),
              { latitude: selectedTask.fromLocation.lat, longitude: selectedTask.fromLocation.lng },
              { latitude: selectedTask.toLocation.lat, longitude: selectedTask.toLocation.lng },
            ]}
            strokeColor={colors.primary500}
            strokeWidth={3}
          />
        ) : null}
      </MapView>
    </View>
  );
}

function WebTaskMap({ tasks, selectedId, currentLocation, onSelect, style }: Props) {
  const selectedIndex = Math.max(0, tasks.findIndex((task) => task._id === selectedId));
  const selectedPositions = WEB_MARKER_POSITIONS[selectedIndex % WEB_MARKER_POSITIONS.length];

  return (
    <View style={[styles.frame, styles.webMap, style]}>
      <View style={[styles.webPark, { top: '26%', right: '-8%' }]} />
      <View style={[styles.webPark, { top: '62%', left: '-10%', width: '38%', height: '24%' }]} />
      <View style={[styles.horizontalRoad, { top: '24%', height: 12 }]} />
      <View style={[styles.horizontalRoad, { top: '54%', height: 14 }]} />
      <View style={[styles.horizontalRoad, { top: '82%', height: 12 }]} />
      <View style={[styles.verticalRoad, { left: '21%', width: 12 }]} />
      <View style={[styles.verticalRoad, { left: '51%', width: 14 }]} />
      <View style={[styles.verticalRoad, { left: '78%', width: 12 }]} />
      <View style={[styles.webRiver, { top: '68%' }]} />
      {tasks.map((task, index) => {
        const positions = WEB_MARKER_POSITIONS[index % WEB_MARKER_POSITIONS.length];
        const isSelected = task._id === selectedId;
        return (
          <View key={task._id}>
            <Pressable
              accessibilityLabel={`Điểm lấy đồ: ${task.store?.name ?? task.title}`}
              onPress={() => onSelect?.(task._id)}
              style={[styles.webMarker, styles.pickupMarker, positions.pickup, isSelected && styles.selectedMarker]}
            >
              <Store size={18} color={colors.onPrimary} />
            </Pressable>
            <Pressable
              accessibilityLabel={`Điểm phát: ${task.toName ?? task.title}`}
              onPress={() => onSelect?.(task._id)}
              style={[styles.webMarker, styles.dropoffMarker, positions.dropoff, isSelected && styles.selectedMarker]}
            >
              <HeartHandshake size={18} color={colors.onPrimary} />
            </Pressable>
          </View>
        );
      })}
      {selectedId ? (
        <View
          pointerEvents="none"
          style={[
            styles.webRoute,
            {
              left: selectedPositions.pickup.left,
              top: selectedPositions.pickup.top,
              width: '42%',
              height: '22%',
            },
          ]}
        />
      ) : null}
      {currentLocation ? <View style={styles.currentLocation} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    backgroundColor: colors.primary50,
  },
  pickupMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: colors.primary500,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  dropoffMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: colors.accent500,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  webMap: {
    backgroundColor: colors.bg,
    position: 'relative',
  },
  webPark: {
    position: 'absolute',
    width: '45%',
    height: '28%',
    borderRadius: 24,
    backgroundColor: colors.primary50,
  },
  horizontalRoad: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
  },
  verticalRoad: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: colors.surface,
  },
  webRiver: {
    position: 'absolute',
    left: '-10%',
    width: '120%',
    height: 42,
    transform: [{ rotate: '10deg' }],
    backgroundColor: colors.infoBg,
  },
  webMarker: {
    position: 'absolute',
    zIndex: 2,
  },
  selectedMarker: {
    transform: [{ scale: 1.08 }],
  },
  webRoute: {
    position: 'absolute',
    borderLeftWidth: 3,
    borderBottomWidth: 3,
    borderColor: colors.primary500,
    zIndex: 1,
  },
  currentLocation: {
    position: 'absolute',
    left: '48%',
    top: '50%',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: colors.info,
  },
  currentMarker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: colors.surface,
    backgroundColor: colors.info,
  },
});
