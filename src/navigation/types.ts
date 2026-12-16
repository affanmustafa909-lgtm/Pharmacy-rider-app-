export type AuthStackParamList = {
  SignIn: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Orders: { filter?: 'all' | 'progress' | 'completed' } | undefined;
  Earnings: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  Tabs: undefined;
  OrderDetail: { number: string };
  Notifications: undefined;
  LiveTracking: { number: string };
  CodCash: undefined;
  Map: undefined;
  DeliveryHistory: undefined;
  EditProfile: undefined;
  DailySummary: undefined;
  Support: undefined;
  Shift: undefined;
  RouteOptimize: undefined;
};
