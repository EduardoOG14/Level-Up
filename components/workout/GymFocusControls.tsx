import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Radius } from '../../constants/theme';
import { Haptics } from '../../services/haptics';

interface GymFocusControlsProps {
  isFocusModeActive: boolean;
  onToggleFocusMode: (active: boolean) => void;
}

export function GymFocusControls({
  isFocusModeActive,
  onToggleFocusMode,
}: GymFocusControlsProps) {
  const handleOpenSpotify = async () => {
    Haptics.medium();
    const spotifyUri = 'spotify://';
    const spotifyWeb = 'https://open.spotify.com';

    try {
      const supported = await Linking.canOpenURL(spotifyUri);
      if (supported) {
        await Linking.openURL(spotifyUri);
      } else {
        await Linking.openURL(spotifyWeb);
      }
    } catch {
      Linking.openURL(spotifyWeb).catch(() => {});
    }
  };

  const handleOpenMusic = async () => {
    Haptics.medium();
    try {
      const supported = await Linking.canOpenURL('music://');
      if (supported) {
        await Linking.openURL('music://');
      } else {
        await handleOpenSpotify();
      }
    } catch {
      await handleOpenSpotify();
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.focusPill, isFocusModeActive && styles.focusPillActive]}
        onPress={() => {
          Haptics.light();
          onToggleFocusMode(!isFocusModeActive);
        }}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        activeOpacity={0.8}
      >
        <Ionicons
          name={isFocusModeActive ? 'headset' : 'headset-outline'}
          size={14}
          color={isFocusModeActive ? Colors.brand.success : Colors.text.muted}
        />
        <Text style={[styles.focusPillText, isFocusModeActive && styles.focusPillTextActive]}>
          {isFocusModeActive ? 'GYM FOCUS ON' : 'GYM FOCUS'}
        </Text>
      </TouchableOpacity>

      <View style={styles.musicRow}>
        <TouchableOpacity
          style={styles.musicBtn}
          onPress={handleOpenSpotify}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          activeOpacity={0.7}
        >
          <Ionicons name="musical-note" size={14} color="#1DB954" />
          <Text style={styles.musicBtnText}>Spotify</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.musicBtn}
          onPress={handleOpenMusic}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
          activeOpacity={0.7}
        >
          <Ionicons name="musical-notes" size={14} color={Colors.brand.primary} />
          <Text style={styles.musicBtnText}>Música</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    backgroundColor: 'rgba(15, 18, 30, 0.85)',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginVertical: 4,
  },
  focusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  focusPillActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  focusPillText: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  focusPillTextActive: {
    color: Colors.brand.success,
  },
  musicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  musicBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 34,
    backgroundColor: Colors.bg.deepCard,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  musicBtnText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
});
