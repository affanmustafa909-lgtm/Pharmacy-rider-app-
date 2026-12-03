/** Approved Rider App design tokens (screenshot source of truth). */

export type AppColors = {
  primary: string;
  primaryBright: string;
  primarySoft: string;
  primaryDark: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  danger: string;
  warning: string;
  warningSoft: string;
  badgeAssigned: string;
  badgeAssignedBg: string;
  badgePreparing: string;
  badgePreparingBg: string;
  badgeOnWay: string;
  badgeOnWayBg: string;
  badgeDelivered: string;
  badgeDeliveredBg: string;
  online: string;
  shadow: string;
};

export const lightColors: AppColors = {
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

/** Dark palette — same brand green, higher-contrast surfaces. */
export const darkColors: AppColors = {
  primary: '#1AA67F',
  primaryBright: '#22C39A',
  primarySoft: '#12352C',
  primaryDark: '#0F8A6A',
  background: '#0B1220',
  surface: '#152033',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  border: '#243044',
  danger: '#F87171',
  warning: '#FBBF24',
  warningSoft: '#3F2E12',
  badgeAssigned: '#FBBF24',
  badgeAssignedBg: '#3F2E12',
  badgePreparing: '#60A5FA',
  badgePreparingBg: '#1E3A5F',
  badgeOnWay: '#34D399',
  badgeOnWayBg: '#064E3B',
  badgeDelivered: '#34D399',
  badgeDeliveredBg: '#064E3B',
  online: '#22C55E',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

/** Default export alias for existing StyleSheets (light). Prefer useTheme().colors for new UI. */
export const colors = lightColors;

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
