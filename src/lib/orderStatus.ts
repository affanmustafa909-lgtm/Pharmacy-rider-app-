import type { TranslationKey } from '../i18n/translations'
import type { AppColors } from '../theme'
import { lightColors } from '../theme'
import type { RiderOrder } from '../types'

export type NextAction = 'confirm' | 'pickup' | 'deliver' | null

/** Derive nextAction from status when mutation responses omit it. */
export function nextActionFromStatus(status: string): NextAction {
  if (status === 'placed') return 'confirm'
  if (status === 'preparing') return 'pickup'
  if (status === 'out_for_delivery') return 'deliver'
  return null
}

export function withNextAction<T extends { status: string; nextAction?: NextAction }>(
  order: T,
): T & { nextAction: NextAction } {
  return {
    ...order,
    nextAction: order.nextAction ?? nextActionFromStatus(order.status),
  }
}

function statusLabelKey(status: string): TranslationKey | null {
  switch (status) {
    case 'placed':
      return 'status.assigned'
    case 'preparing':
      return 'status.preparing'
    case 'out_for_delivery':
      return 'status.outForDelivery'
    case 'delivered':
      return 'status.delivered'
    case 'cancelled':
      return 'status.cancelled'
    default:
      return null
  }
}

export function statusBadge(
  status: string,
  colors: AppColors = lightColors,
  t?: (key: TranslationKey) => string,
): {
  label: string
  color: string
  background: string
} {
  const key = statusLabelKey(status)
  const label = key && t ? t(key) : key ? fallbackStatus(key) : status
  switch (status) {
    case 'placed':
      return { label, color: colors.badgeAssigned, background: colors.badgeAssignedBg }
    case 'preparing':
      return { label, color: colors.badgePreparing, background: colors.badgePreparingBg }
    case 'out_for_delivery':
      return { label, color: colors.badgeOnWay, background: colors.badgeOnWayBg }
    case 'delivered':
      return { label, color: colors.badgeDelivered, background: colors.badgeDeliveredBg }
    case 'cancelled':
      return { label, color: colors.danger, background: colors.warningSoft }
    default:
      return { label, color: colors.textSecondary, background: colors.border }
  }
}

function fallbackStatus(key: TranslationKey): string {
  const map: Partial<Record<TranslationKey, string>> = {
    'status.assigned': 'Assigned',
    'status.preparing': 'Preparing',
    'status.outForDelivery': 'Out for Delivery',
    'status.delivered': 'Delivered',
    'status.cancelled': 'Cancelled',
  }
  return map[key] || key
}

export function primaryActionLabel(
  action: NextAction,
  t?: (key: TranslationKey) => string,
): string {
  if (action === 'confirm') return t ? t('action.confirm') : 'Start Delivery'
  if (action === 'pickup') return t ? t('action.pickup') : 'Mark Picked Up'
  if (action === 'deliver') return t ? t('action.deliver') : 'Mark Delivered'
  return ''
}

export function isActiveOrder(order: RiderOrder) {
  return ['placed', 'preparing', 'out_for_delivery'].includes(order.status)
}

export function isInProgress(order: RiderOrder) {
  return ['preparing', 'out_for_delivery'].includes(order.status)
}

export function isCompleted(order: RiderOrder) {
  return order.status === 'delivered'
}

export function formatMoney(value: number) {
  return `Rs. ${Number(value || 0).toLocaleString('en-PK', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatPlacedAt(iso?: string) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const today = new Date()
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return sameDay ? `Placed: ${time} Today` : `Placed: ${date.toLocaleString()}`
}
