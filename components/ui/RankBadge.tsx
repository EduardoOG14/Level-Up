import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getRankByLevel, type RankKey } from '../../constants/ranks';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';

interface RankBadgeProps {
  rankKey: RankKey | string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const RANK_DATA: Record<string, { code: string; color: string; name: string }> = {
  E: { code: 'E', color: Colors.ranks.E, name: 'Rango E' },
  D: { code: 'D', color: Colors.ranks.D, name: 'Rango D' },
  C: { code: 'C', color: Colors.ranks.C, name: 'Rango C' },
  B: { code: 'B', color: Colors.ranks.B, name: 'Rango B' },
  A: { code: 'A', color: Colors.ranks.A, name: 'Rango A' },
  S: { code: 'S', color: Colors.ranks.S, name: 'Rango S' },
  SS: { code: 'SS', color: Colors.ranks.SS, name: 'Rango SS' },
  SSS: { code: 'SSS', color: Colors.ranks.SSS, name: 'Rango SSS' },
};

export function RankBadge({ rankKey, size = 'md', showLabel = true }: RankBadgeProps) {
  const rank = RANK_DATA[rankKey] || RANK_DATA['E'];

  const sizeMap = {
    sm: { container: 40, code: 14, fontSize: Fonts.sizes.xs },
    md: { container: 56, code: 18, fontSize: Fonts.sizes.sm },
    lg: { container: 80, code: 24, fontSize: Fonts.sizes.base },
  };

  const s = sizeMap[size];

  return (
    <View style={styles.wrapper}>
      <View style={[
        styles.badge,
        {
          width: s.container,
          height: s.container,
          borderRadius: s.container / 2,
          borderColor: rank.color,
          backgroundColor: rank.color + '18',
        }
      ]}>
        <Text style={[styles.codeText, { color: rank.color, fontSize: s.code }]}>{rank.code}</Text>
      </View>
      {showLabel && (
        <Text style={[styles.label, { color: rank.color, fontSize: s.fontSize }]}>
          {rank.name}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  codeText: {
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontFamily: Fonts.semibold,
  },
});
