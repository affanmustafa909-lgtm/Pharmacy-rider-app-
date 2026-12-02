export type AuthStackParamList = {
  SignIn: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Orders: { filter?: 'all' | 'progress' | 'completed' } | undefined;
  Map: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  Tabs: undefined;
  OrderDetail: { number: string };
  Notifications: undefined;
  LiveTracking: { number: string };
};
