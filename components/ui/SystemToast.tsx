import React, { useEffect, useId, useRef } from 'react';
import {
  Animated,
  Platform,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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

interface SystemToastProps {
  inModal?: boolean;
  modalActive?: boolean;
}

export function SystemToast({ inModal = false, modalActive = true }: SystemToastProps) {
  const { currentToast, dismissToast, modalHosts, pushModalHost, popModalHost } = useToastStore();
  const hostId = useId();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!inModal || !modalActive) return;
    pushModalHost(hostId);
    return () => {
      popModalHost(hostId);
    };
  }, [inModal, modalActive, hostId, pushModalHost, popModalHost]);

  const isActiveHost = inModal
    ? modalActive && modalHosts[modalHosts.length - 1] === hostId
    : modalHosts.length === 0;

  useEffect(() => {
    if (currentToast && isActiveHost) {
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
  }, [currentToast?.id, isActiveHost]);

  if (!currentToast || !isActiveHost) return null;

  const toneCfg = TONE_MAP[currentToast.tone || 'cyan'];
  const fallbackTop = Platform.OS === 'android' ? (RNStatusBar.currentHeight || 0) + 6 : 10;
  const topOffset = Math.max(insets.top + 6, fallbackTop);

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
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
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
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.lg,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    elevation: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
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
    gap: 2,
  },
  tagText: {
    fontSize: 11,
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
    fontSize: 11.5,
    fontFamily: Fonts.medium,
  },
});
