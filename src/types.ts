export type RiderProfile = {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  storeId: string | null;
  storeName: string;
  storeAddress: string;
  isPrimary: boolean;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  storeId?: string | null;
};

export type RiderCodInfo = {
  isCod: boolean;
  expectedAmount: number | null;
  collectedAmount: number | null;
  collectedAt: string | null;
  note?: string;
};

export type RiderOrderItem = {
  productId: string | null;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type RiderOrder = {
  id: string;
  number: string;
  status: string;
  deliveryType: string;
  paymentLabel: string;
  paymentStatus?: string;
  total: number;
  productSubtotal?: number;
  deliveryCharge?: number;
  serviceCharge?: number;
  bfpCharge?: number;
  storeName?: string;
  storeAddress?: string;
  storePhone?: string;
  addressLine?: string;
  customerName?: string;
  customerPhone?: string;
  nextAction?: 'confirm' | 'pickup' | 'deliver' | null;
  itemCount?: number;
  items?: RiderOrderItem[];
  createdAt?: string;
  cod?: RiderCodInfo;
  deliveryDistanceKm?: number | null;
};

export type RiderNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type PharmacyOption = {
  id: string;
  name: string;
  address?: string;
  city?: string;
};

export type OrderMessage = {
  id: string;
  body: string;
  senderRole: string;
  senderName: string;
  createdAt: string;
};
