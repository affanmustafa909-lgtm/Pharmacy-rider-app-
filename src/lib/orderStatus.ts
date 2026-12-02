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

export function statusBadge(status: string): {
  label: string
  color: string
  background: string
} {
  switch (status) {
    case 'placed':
      return { label: 'Assigned', color: '#B45309', background: '#FEF3C7' }
    case 'preparing':
      return { label: 'Preparing', color: '#1D4ED8', background: '#DBEAFE' }
    case 'out_for_delivery':
      return { label: 'Out for Delivery', color: '#047857', background: '#D1FAE5' }
    case 'delivered':
      return { label: 'Delivered', color: '#047857', background: '#D1FAE5' }
    case 'cancelled':
      return { label: 'Cancelled', color: '#B91C1C', background: '#FEE2E2' }
    default:
      return { label: status, color: '#4B5563', background: '#F3F4F6' }
  }
}

export function primaryActionLabel(action: NextAction): string {
  if (action === 'confirm') return 'Start Delivery'
  if (action === 'pickup') return 'Mark Picked Up'
  if (action === 'deliver') return 'Mark Delivered'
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
