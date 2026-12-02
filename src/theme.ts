/** Approved Rider App design tokens (screenshot source of truth). */
export const colors = {
  primary: '#0F8A6A',
  primaryBright: '#17A589',
  primarySoft: '#E8F7F3',
  primaryDark: '#0B6B52',
  background: '#F5F7FA',
  surface: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#DC2626',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  badgeAssigned: '#F59E0B',
  badgeAssignedBg: '#FEF3C7',
  badgePreparing: '#3B82F6',
  badgePreparingBg: '#DBEAFE',
  badgeOnWay: '#10B981',
  badgeOnWayBg: '#D1FAE5',
  badgeDelivered: '#059669',
  badgeDeliveredBg: '#D1FAE5',
  online: '#22C55E',
  shadow: 'rgba(15, 23, 42, 0.08)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const typography = {
  hero: { fontSize: 28, fontWeight: '800' as const, color: colors.text },
  title: { fontSize: 22, fontWeight: '800' as const, color: colors.text },
  subtitle: { fontSize: 15, fontWeight: '500' as const, color: colors.textSecondary },
  body: { fontSize: 15, fontWeight: '500' as const, color: colors.text },
  caption: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
  label: { fontSize: 13, fontWeight: '700' as const, color: colors.textSecondary },
  button: { fontSize: 16, fontWeight: '700' as const, color: '#FFFFFF' },
};

export const shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
};
