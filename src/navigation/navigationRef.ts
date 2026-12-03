import { createNavigationContainerRef } from '@react-navigation/native';

import type { AppStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<AppStackParamList>();

export function navigateToOrderDetail(orderNumber: string) {
  if (!orderNumber || !navigationRef.isReady()) return;
  navigationRef.navigate('OrderDetail', { number: orderNumber });
}
