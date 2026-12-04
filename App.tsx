import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { I18nProvider, useI18n } from './src/context/I18nContext';
import { OnlineProvider, useOnline } from './src/context/OnlineContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { ensureLocationPermission, getCurrentPosition } from './src/lib/location';
import { postRiderLocation } from './src/lib/api';
import { syncInboxToSystemNotifications } from './src/lib/pushNotifications';
import { navigationRef } from './src/navigation/navigationRef';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './src/navigation/types';
import { CodCashScreen } from './src/screens/CodCashScreen';
import { DailySummaryScreen } from './src/screens/DailySummaryScreen';
import { DeliveryHistoryScreen } from './src/screens/DeliveryHistoryScreen';
import { EarningsScreen } from './src/screens/EarningsScreen';
import { EditProfileScreen } from './src/screens/EditProfileScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LiveTrackingScreen } from './src/screens/LiveTrackingScreen';
import { MapScreen } from './src/screens/MapScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { OrderDetailScreen } from './src/screens/OrderDetailScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { SupportScreen } from './src/screens/SupportScreen';
import { Icon, type FaName } from './src/components/Icon';
import { colors as lightColors } from './src/theme';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <AuthStack.Screen name="SignIn" component={SignInScreen} />
      <AuthStack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ headerShown: true, title: t('register.title'), headerTintColor: colors.primary }}
      />
    </AuthStack.Navigator>
  );
}

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const { colors } = useTheme();
  const icons: Record<string, FaName> = {
    Home: 'home',
    Orders: 'cube',
    Earnings: 'coins',
    Profile: 'user',
  };
  return (
    <View style={{ alignItems: 'center' }}>
      <Icon
        name={icons[label] || 'circle'}
        size="md"
        color={focused ? colors.primary : colors.textMuted}
      />
    </View>
  );
}

function MainTabs() {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
          borderTopColor: colors.border,
          backgroundColor: colors.surface,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        tabBarIcon: ({ focused }) => <TabIcon label={route.name} focused={focused} />,
      })}
    >
      <Tabs.Screen name="Home" component={HomeScreen} options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="Orders" component={OrdersScreen} options={{ title: t('tabs.orders') }} />
      <Tabs.Screen name="Earnings" component={EarningsScreen} options={{ title: t('tabs.earnings') }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: t('tabs.profile') }} />
    </Tabs.Navigator>
  );
}

function GpsHeartbeat() {
  const { authed } = useAuth();
  const { tracking } = useOnline();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!authed || !tracking) {
      if (timer.current) clearInterval(timer.current);
      return;
    }
    let cancelled = false;
    const ping = async () => {
      try {
        const allowed = await ensureLocationPermission();
        if (!allowed || cancelled) return;
        const pos = await getCurrentPosition();
        await postRiderLocation(pos.latitude, pos.longitude);
      } catch {
        /* optional between actions */
      }
    };
    void ping();
    timer.current = setInterval(() => void ping(), 45000);
    return () => {
      cancelled = true;
      if (timer.current) clearInterval(timer.current);
    };
  }, [authed, tracking]);

  return null;
}

/** While FCM is pending company Firebase setup, sync real inbox rows to system banners in-foreground. */
function NotificationHeartbeat() {
  const { authed } = useAuth();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Inbox sync must run whenever authenticated — including offline/break with active trips.
    if (!authed) {
      if (timer.current) clearInterval(timer.current);
      return;
    }
    let cancelled = false;
    const sync = async () => {
      if (cancelled) return;
      try {
        await syncInboxToSystemNotifications();
      } catch {
        /* keep session; retry next tick */
      }
    };
    void sync();
    timer.current = setInterval(() => void sync(), 25000);
    return () => {
      cancelled = true;
      if (timer.current) clearInterval(timer.current);
    };
  }, [authed]);

  return null;
}

function MainNavigator() {
  return (
    <>
      <GpsHeartbeat />
      <NotificationHeartbeat />
      <AppStack.Navigator screenOptions={{ headerShown: false }}>
        <AppStack.Screen name="Tabs" component={MainTabs} />
        <AppStack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <AppStack.Screen name="Notifications" component={NotificationsScreen} />
        <AppStack.Screen name="LiveTracking" component={LiveTrackingScreen} />
        <AppStack.Screen name="CodCash" component={CodCashScreen} />
        <AppStack.Screen name="Map" component={MapScreen} />
        <AppStack.Screen name="DeliveryHistory" component={DeliveryHistoryScreen} />
        <AppStack.Screen name="EditProfile" component={EditProfileScreen} />
        <AppStack.Screen name="DailySummary" component={DailySummaryScreen} />
        <AppStack.Screen name="Support" component={SupportScreen} />
      </AppStack.Navigator>
    </>
  );
}

function Root() {
  const { booting, authed } = useAuth();
  const { colors, isDark } = useTheme();
  if (booting) {
    return (
      <View style={[styles.boot, { backgroundColor: colors.background }]}>
        <Text style={[styles.bootBrand, { color: colors.primary }]}>Hera Pharmacy</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }
  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      {authed ? <MainNavigator /> : <AuthNavigator />}
    </>
  );
}

function ThemedNavigation() {
  const { colors, isDark } = useTheme();
  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.danger,
    },
  };
  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Root />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <OnlineProvider>
                <ThemedNavigation />
              </OnlineProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: lightColors.background,
  },
  bootBrand: { fontSize: 22, fontWeight: '800', color: lightColors.primary },
});
