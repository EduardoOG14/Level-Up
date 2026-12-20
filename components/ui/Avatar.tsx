import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts } from '../../constants/theme';

export interface PresetAvatar {
  id: string;
  label: string;
  emoji: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  { id: 'shadow_hunter', label: 'Sombra', emoji: '⚔️', icon: 'shield-half-outline', color: '#8B5CF6' },
  { id: 'lightning_hunter', label: 'Rayo', emoji: '⚡', icon: 'flash-outline', color: '#00E5FF' },
  { id: 'titan_warrior', label: 'Titán', emoji: '🛡️', icon: 'shield-checkmark-outline', color: '#E0B14C' },
  { id: 'fire_dragon', label: 'Dragón', emoji: '🐉', icon: 'flame-outline', color: '#E5484D' },
  { id: 'cortex_cyborg', label: 'Cortex', emoji: '🤖', icon: 'hardware-chip-outline', color: '#4CC38A' },
  { id: 'lone_wolf', label: 'Lobo', emoji: '🐺', icon: 'moon-outline', color: '#A3A9B8' },
];

export function renderAvatarContent(avatar?: string, name?: string, size: number = 80) {
  if (avatar) {
    if (avatar.startsWith('preset:')) {
      const presetId = avatar.replace('preset:', '');
      const preset = PRESET_AVATARS.find((p) => p.id === presetId) || PRESET_AVATARS[0];
      return (
        <View
          style={[
            styles.avatarContainer,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: preset.color + '20',
              borderColor: preset.color,
              borderWidth: 1.5,
            },
          ]}
        >
          <Ionicons name={preset.icon} size={Math.round(size * 0.44)} color={preset.color} />
        </View>
      );
    }
    return (
      <Image
        source={{ uri: avatar }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
        }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={[
        styles.avatarContainer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: Colors.brand.primary,
        },
      ]}
    >
      <Text style={{ color: Colors.text.inverse, fontSize: size * 0.45, fontFamily: Fonts.bold }}>
        {name ? name.charAt(0).toUpperCase() : 'C'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
