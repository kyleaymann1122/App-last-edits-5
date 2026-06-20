import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ServiceRequest } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';

interface RequestCardProps {
  request: ServiceRequest;
}

const STATUS_MAP = {
  pending: { label: 'في الانتظار', color: '#F59E0B' },
  inprogress: { label: 'جاري التنفيذ', color: '#3B82F6' },
  completed: { label: 'مكتمل', color: '#22C55E' },
  cancelled: { label: 'ملغي', color: '#EF4444' },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  return `منذ ${days} يوم`;
}

export function RequestCard({ request }: RequestCardProps) {
  const colors = useColors();
  const status = STATUS_MAP[request.status];

  const urgencyColor = request.urgency === 'urgent' ? '#E53935' : request.urgency === 'today' ? '#F59E0B' : '#27AE60';

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.time, { color: colors.mutedForeground }]}>{timeAgo(request.createdAt)}</Text>
        <View style={styles.headerRight}>
          <View style={[styles.statusBadge, { backgroundColor: status.color + '18' }]}>
            <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
          </View>
          <Text style={[styles.service, { color: colors.foreground }]}>{request.serviceName}</Text>
        </View>
      </View>

      <Text style={[styles.description, { color: colors.foreground }]} numberOfLines={2}>
        {request.description}
      </Text>

      <View style={styles.footer}>
        <View style={[styles.urgencyBadge, { backgroundColor: urgencyColor + '15' }]}>
          <Feather name="clock" size={11} color={urgencyColor} />
          <Text style={[styles.urgencyText, { color: urgencyColor }]}>{request.urgencyName}</Text>
        </View>
        <View style={styles.areaRow}>
          <Text style={[styles.area, { color: colors.mutedForeground }]}>{request.area}</Text>
          <Feather name="map-pin" size={12} color={colors.mutedForeground} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  service: {
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'right',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Cairo_600SemiBold',
  },
  time: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  description: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  areaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  area: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  urgencyBadge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  urgencyText: {
    fontSize: 11,
    fontFamily: 'Cairo_600SemiBold',
  },
});
