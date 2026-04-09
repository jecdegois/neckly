import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { TherapyProvider, useTherapy } from '@/context/TherapyContext';
import AppSplashScreen from '@/components/app-splash-screen';

export const unstable_settings = {
  anchor: '(tabs)',
};

function InnerLayout() {
  const { settings } = useTherapy();
  const theme = settings.darkMode ? DarkTheme : DefaultTheme;
  const [showSplash, setShowSplash] = useState(true);

  // Fade overlay for smooth dark/light transition
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = 0.18;
    opacity.value = withTiming(0, { duration: 350 });
  }, [settings.darkMode]);

  const overlayStyle = useAnimatedStyle(() => ({
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: settings.darkMode ? '#000' : '#fff',
    opacity: opacity.value,
    pointerEvents: 'none',
    zIndex: 9999,
  }));

  return (
    <ThemeProvider value={theme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <Animated.View style={overlayStyle} />
      <StatusBar style={settings.darkMode ? 'light' : 'dark'} />
      {showSplash && <AppSplashScreen onFinish={() => setShowSplash(false)} />}
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <TherapyProvider>
      <InnerLayout />
    </TherapyProvider>
  );
}
