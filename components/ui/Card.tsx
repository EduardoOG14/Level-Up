import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Radius, Spacing } from '../../constants/theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'deep' | 'outlined' | 'violet';
}

export function Card({ children, style, variant = 'default' }: CardProps) {
  return (
    <View style={[styles.base, styles[variant], style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    padding: Spacing.base,
  },
  default: {
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  elevated: {
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  deep: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  outlined: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.brand.primary,
  },
  violet: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.borderViolet,
  },
});
