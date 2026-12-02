import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { OnlineProvider, useOnline } from './src/context/OnlineContext';
import { ensureLocationPermission, getCurrentPosition } from './src/lib/location';
import { postRiderLocation } from './src/lib/api';
import type { AppStackParamList, AuthStackParamList, MainTabParamList } from './src/navigation/types';
import { HomeScreen } from './src/screens/HomeScreen';
import { LiveTrackingScreen } from './src/screens/LiveTrackingScreen';
import { MapScreen } from './src/screens/MapScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { OrderDetailScreen } from './src/screens/OrderDetailScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { Icon, type FaName } from './src/components/Icon';
import { colors } from './src/theme';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tabs = createBottomTabNavigator<MainTabParamList>();

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="SignIn" component={SignInScreen} />
      <AuthStack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ headerShown: true, title: 'Join as Rider', headerTintColor: colors.primary }}
      />
    </AuthStack.Navigator>
  );
}

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const icons: Record<string, FaName> = {
    Home: 'home',
    Orders: 'cube',
    Map: 'map',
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
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Orders" component={OrdersScreen} options={{ title: 'Orders' }} />
      <Tabs.Screen name="Map" component={MapScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

function GpsHeartbeat() {
  const { authed } = useAuth();
  const { online } = useOnline();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!authed || !online) {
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
  }, [authed, online]);

  return null;
}

function MainNavigator() {
  return (
    <>
      <GpsHeartbeat />
      <AppStack.Navigator screenOptions={{ headerShown: false }}>
        <AppStack.Screen name="Tabs" component={MainTabs} />
        <AppStack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <AppStack.Screen name="Notifications" component={NotificationsScreen} />
        <AppStack.Screen name="LiveTracking" component={LiveTrackingScreen} />
      </AppStack.Navigator>
    </>
  );
}

function Root() {
  const { booting, authed } = useAuth();
  if (booting) {
    return (
      <View style={styles.boot}>
        <Text style={styles.bootBrand}>Hera Pharmacy</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }
  return authed ? <MainNavigator /> : <AuthNavigator />;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <OnlineProvider>
            <NavigationContainer>
              <StatusBar barStyle="dark-content" />
              <Root />
            </NavigationContainer>
          </OnlineProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  bootBrand: { fontSize: 22, fontWeight: '800', color: colors.primary },
});
