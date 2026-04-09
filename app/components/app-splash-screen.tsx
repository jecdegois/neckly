import React, { useEffect } from 'react';
import { View, Image, Text, StyleSheet, ImageSourcePropType } from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, runOnJS,
} from 'react-native-reanimated';

const CUSTOM_LOGO: ImageSourcePropType | null = require('@/assets/images/logo_neckly.jpeg');

const FALLBACK_LOGO = require('@/assets/images/splash-icon.png');

const BG_COLOR = '#101c22';
const ACCENT = '#13a4ec';
const DURATION_MS = 3000;

type Props = {
  onFinish: () => void;
};

export default function AppSplashScreen({ onFinish }: Props) {
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.82);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    // Fade + scale in
    logoOpacity.value = withTiming(1, { duration: 600 });
    logoScale.value = withTiming(1, { duration: 600 });

    // Fade out the whole screen after DURATION_MS, then call onFinish
    screenOpacity.value = withDelay(
      DURATION_MS - 400,
      withTiming(0, { duration: 400 }, (finished) => {
        if (finished) runOnJS(onFinish)();
      }),
    );
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const logoSource = CUSTOM_LOGO ?? FALLBACK_LOGO;

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      <Animated.View style={[styles.logoWrap, logoStyle]}>
        <Image
          source={logoSource}
          style={styles.logo}
          resizeMode="contain"
          // Si la imagen falla, no rompe la app
          onError={() => {}}
        />
        <Text style={styles.appName}>Neckly</Text>
        <Text style={styles.tagline}>Terapia TENS inteligente</Text>
      </Animated.View>

      <View style={styles.footer}>
        <View style={styles.dot} />
        <View style={[styles.dot, styles.dotActive]} />
        <View style={styles.dot} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BG_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
  },
  logoWrap: {
    alignItems: 'center',
    gap: 16,
  },
  logo: {
    width: 120,
    height: 120,
  },
  appName: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
  },
  tagline: {
    fontSize: 14,
    color: ACCENT,
    fontWeight: '500',
    letterSpacing: 1,
  },
  footer: {
    position: 'absolute',
    bottom: 60,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2a3f4d',
  },
  dotActive: {
    width: 20,
    backgroundColor: ACCENT,
  },
});
