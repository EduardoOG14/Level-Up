import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore, type SystemToastTone } from '../../stores/toastStore';
import { Colors, Fonts, Radius } from '../../constants/theme';

const TONE_MAP: Record<SystemToastTone, { color: string; bg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  cyan: {
    color: Colors.brand.primary,
    bg: 'rgba(0, 229, 255, 0.14)',
    icon: 'flash',
  },
  gold: {
    color: Colors.brand.gold,
    bg: 'rgba(245, 158, 11, 0.16)',
    icon: 'trophy',
  },
  violet: {
    color: Colors.brand.secondary,
    bg: 'rgba(139, 92, 246, 0.16)',
    icon: 'sparkles',
  },
  emerald: {
    color: Colors.brand.success,
    bg: 'rgba(16, 185, 129, 0.16)',
    icon: 'checkmark-circle',
  },
  danger: {
    color: Colors.brand.danger,
    bg: 'rgba(239, 68, 68, 0.16)',
    icon: 'warning',
  },
};

export function SystemToast() {
  const { currentToast, dismissToast } = useToastStore();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (currentToast) {
      translateY.setValue(-40);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          tension: 75,
          friction: 10,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [currentToast?.id]);

  if (!currentToast) return null;

  const toneCfg = TONE_MAP[currentToast.tone || 'cyan'];
  const topOffset = Math.max(insets.top, Platform.OS === 'android' ? 14 : 10) + 6;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: topOffset,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={dismissToast}
        style={[
          styles.toastCard,
          {
            borderColor: toneCfg.color,
            shadowColor: toneCfg.color,
          },
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: toneCfg.bg }]}>
          <Ionicons name={toneCfg.icon} size={16} color={toneCfg.color} />
        </View>
        <View style={styles.textCol}>
          {currentToast.tag ? (
            <Text style={[styles.tagText, { color: toneCfg.color }]}>{currentToast.tag}</Text>
          ) : null}
          <Text style={styles.titleText} numberOfLines={2}>
            {currentToast.title}
          </Text>
          {currentToast.subtitle ? (
            <Text style={styles.subtitleText} numberOfLines={1}>
              {currentToast.subtitle}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 99999,
    elevation: 24,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(11, 15, 26, 0.96)',
    borderRadius: Radius.lg,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 1,
  },
  tagText: {
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  titleText: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  subtitleText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.medium,
  },
});
