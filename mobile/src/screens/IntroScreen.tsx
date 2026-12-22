import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, DEVELOPER_NAME } from '../config/constants';

interface IntroScreenProps {
  onFinish: () => void;
}

export const IntroScreen: React.FC<IntroScreenProps> = ({ onFinish }) => {
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textSlide = useRef(new Animated.Value(28)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const creditOpacity = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.4,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 55,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textSlide, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(creditOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(onFinish, 2900);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <LinearGradient colors={['#030307', '#10061E', '#05050A']} style={styles.container}>
      <Animated.View style={[styles.glowOrb, { opacity: glowPulse }]} />

      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}
      >
        <Image source={require('../../assets/logo.jpg')} style={styles.logo} />
      </Animated.View>

      <Animated.View
        style={{
          opacity: textOpacity,
          transform: [{ translateY: textSlide }],
          alignItems: 'center',
        }}
      >
        <Text style={styles.welcome}>WELCOME</Text>
        <Text style={styles.brand}>STORM MUSIC</Text>
      </Animated.View>

      <Animated.View style={[styles.creditWrap, { opacity: creditOpacity }]}>
        <View style={styles.divider} />
        <Text style={styles.credit}>made BY {DEVELOPER_NAME}</Text>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  glowOrb: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(168, 85, 247, 0.22)',
  },
  logoWrap: {
    width: 150,
    height: 150,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    marginBottom: 28,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.85,
    shadowRadius: 24,
    elevation: 18,
  },
  logo: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  welcome: {
    color: COLORS.accent,
    fontSize: 13,
    letterSpacing: 6,
    fontWeight: '600',
    marginBottom: 6,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
  },
  creditWrap: {
    position: 'absolute',
    bottom: 54,
    alignItems: 'center',
  },
  divider: {
    width: 44,
    height: 2,
    backgroundColor: COLORS.primary,
    marginBottom: 12,
    borderRadius: 2,
  },
  credit: {
    color: COLORS.textMuted,
    fontSize: 13,
    letterSpacing: 2.5,
    fontWeight: '600',
  },
});
