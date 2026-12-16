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
    { label: 'FUERZA', val: stats.strength || 10, max: 100, color: '#EF4444', icon: 'barbell' },
    { label: 'AGILIDAD', val: stats.agility || 10, max: 100, color: '#00E5FF', icon: 'flash' },
    { label: 'VITALIDAD', val: stats.vitality || 10, max: 100, color: '#10B981', icon: 'heart' },
    { label: 'DISCIPLINA', val: stats.discipline || 10, max: 100, color: '#8B5CF6', icon: 'shield' },
    { label: 'PERCEPCIÓN', val: Math.max(10, stats.mind || 10), max: 100, color: '#F59E0B', icon: 'eye' },
    { label: 'PODER SOMBRÍO', val: Math.round(((stats.strength + stats.discipline) / 2) + hunterLevel * 2), max: 100, color: '#CBD5E1', icon: 'skull' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.badgeRow}>
          <Ionicons name="hardware-chip-outline" size={14} color={Colors.brand.primary} />
          <Text style={styles.badgeText}>TELEMETRÍA HEXAGONAL</Text>
        </View>
        <Text style={styles.combatPowerText}>Poder: {combatPower.toLocaleString()}</Text>
      </View>

      {/* Grid Hexagonal de Atributos */}
      <View style={styles.grid}>
        {attributes.map((attr, idx) => {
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
                      shadowColor: attr.color,
                      shadowOpacity: 0.6,
                      shadowRadius: 6,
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
          <Text style={styles.classPillText}>CLASE: CAZADOR DE ÉLITE MULTIDISCIPLINAR</Text>
        </View>
        <Text style={styles.footerNote}>Nivel {hunterLevel} • Rango Activo</Text>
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
    gap: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.6,
  },
  combatPowerText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.extrabold,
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
    padding: 9,
  },
  hexItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  hexLabel: {
    fontSize: 9.5,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.5,
    flex: 1,
    marginLeft: 4,
  },
  hexValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.extrabold,
  },
  barTrack: {
    height: 4,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  classPill: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  classPillText: {
    color: Colors.brand.primary,
    fontSize: 9,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  footerNote: {
    color: Colors.text.muted,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },
});
