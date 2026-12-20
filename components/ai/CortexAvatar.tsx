import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/theme';

interface CortexAvatarProps {
  size?: 'sm' | 'md' | 'lg';
  showPulse?: boolean;
}

export function CortexAvatar({ size = 'md' }: CortexAvatarProps) {
  const sizeMap = {
    sm: { container: 36, img: 32, iconSize: 16 },
    md: { container: 48, img: 44, iconSize: 22 },
    lg: { container: 80, img: 76, iconSize: 32 },
  };

  const s = sizeMap[size];

  let imageSource;
  try {
    imageSource = require('../../assets/cortex-avatar.png');
  } catch {
    imageSource = null;
  }

  return (
    <View style={[styles.wrapper, { width: s.container, height: s.container }]}>
      <View
        style={[
          styles.core,
          {
            width: s.img,
            height: s.img,
            borderRadius: s.img / 2,
          },
        ]}
      >
        {imageSource ? (
          <Image
            source={imageSource}
            style={{ width: s.img, height: s.img, borderRadius: s.img / 2 }}
            resizeMode="cover"
          />
        ) : (
          <Ionicons name="hardware-chip-outline" size={s.iconSize} color={Colors.brand.primary} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  core: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
});
