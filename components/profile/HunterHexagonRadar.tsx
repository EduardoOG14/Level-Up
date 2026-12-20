import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { UserStats } from '../../stores/userStore';

interface HexagonRadarProps {
  stats: UserStats;
  hunterLevel: number;
  combatPower: number;
}

export function HunterHexagonRadar({ stats, hunterLevel, combatPower }: HexagonRadarProps) {
  // Atributos de Solo Leveling: Fuerza, Agilidad, Vitalidad, Mente/Disciplina, Percepción, Resistencia
  const attributes = [
    { label: 'Fuerza', val: stats.strength || 10, max: 100, color: '#E5484D', icon: 'barbell' },
    { label: 'Agilidad', val: stats.agility || 10, max: 100, color: '#00E5FF', icon: 'flash' },
    { label: 'Vitalidad', val: stats.vitality || 10, max: 100, color: '#4CC38A', icon: 'heart' },
    { label: 'Disciplina', val: stats.discipline || 10, max: 100, color: '#8B5CF6', icon: 'shield' },
    { label: 'Percepción', val: Math.max(10, stats.mind || 10), max: 100, color: '#E0B14C', icon: 'eye' },
    { label: 'Poder sombrío', val: Math.round(((stats.strength + stats.discipline) / 2) + hunterLevel * 2), max: 100, color: '#A3A9B8', icon: 'skull' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.badgeRow}>
          <Ionicons name="hardware-chip-outline" size={14} color={Colors.brand.primary} />
          <Text style={styles.badgeText}>Telemetría hexagonal</Text>
        </View>
        <Text style={styles.combatPowerText}>Poder: {combatPower.toLocaleString()}</Text>
      </View>

      {/* Grid Hexagonal de Atributos */}
      <View style={styles.grid}>
        {attributes.map((attr) => {
          const percent = Math.min(100, Math.round((attr.val / attr.max) * 100));

          return (
            <View key={attr.label} style={[styles.hexItem, { borderColor: attr.color + '44' }]}>
              <View style={styles.hexItemHeader}>
                <Ionicons name={attr.icon as any} size={12} color={attr.color} />
                <Text style={[styles.hexLabel, { color: attr.color }]}>{attr.label}</Text>
                <Text style={styles.hexValue}>{attr.val}</Text>
              </View>

              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${percent}%`,
                      backgroundColor: attr.color,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.footerRow}>
        <View style={styles.classPill}>
          <Text style={styles.classPillText}>Clase: Cazador multidisciplinar</Text>
        </View>
        <Text style={styles.footerNote}>Nivel {hunterLevel} • Rango activo</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginVertical: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeText: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.semibold,
  },
  combatPowerText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 4,
  },
  hexItem: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  hexItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  hexLabel: {
    fontSize: 12,
    fontFamily: Fonts.semibold,
    flex: 1,
    marginLeft: 4,
  },
  hexValue: {
    color: Colors.text.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  classPill: {
    backgroundColor: 'rgba(0, 229, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  classPillText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  footerNote: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
});
