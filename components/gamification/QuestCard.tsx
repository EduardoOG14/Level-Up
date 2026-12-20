import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: 'exercise' | 'nutrition' | 'hydration' | 'sleep' | 'mental';
  xpReward: number;
  awardedXP?: number;
  awardedStatGain?: number;
  statBoost?: { stat: string; value: number };
  icon: string;
  completed: boolean;
  exerciseName?: string;
  targetMuscles?: string[];
  sets?: number;
  reps?: string;
  duration?: string;
  difficulty?: string;
  instructions?: string[];
  cortexAdvice?: string;
  videoUrl?: string;
  exerciseKey?: string;
}

interface QuestCardProps {
  quest: Quest;
  onComplete: (questId: string) => void;
  onPress?: (quest: Quest) => void;
}

const categoryColors: Record<string, string> = {
  exercise: Colors.brand.primary,
  nutrition: Colors.brand.success,
  hydration: Colors.brand.info,
  sleep: Colors.brand.secondary,
  mental: Colors.brand.gold,
};

const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  exercise: 'barbell-outline',
  nutrition: 'nutrition-outline',
  hydration: 'water-outline',
  sleep: 'moon-outline',
  mental: 'bulb-outline',
};

export function QuestCard({ quest, onComplete, onPress }: QuestCardProps) {
  const color = categoryColors[quest.category] || Colors.brand.primary;
  const iconName = categoryIcons[quest.category] || 'flash-outline';

  return (
    <TouchableOpacity
      style={[styles.container, quest.completed && styles.completed]}
      onPress={() => onPress?.(quest)}
      activeOpacity={0.75}
    >
      <View style={[styles.iconContainer, { backgroundColor: Colors.bg.elevated }]}>
        <Ionicons name={iconName} size={18} color={color} />
      </View>

      <View style={styles.content}>
        <Text style={[styles.title, quest.completed && styles.completedText]}>
          {quest.title}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {quest.description}
        </Text>
        <View style={styles.rewards}>
          <Text style={styles.xp}>+{quest.xpReward} XP</Text>
          {quest.statBoost && (
            <Text style={styles.statBoost}>
              +{quest.statBoost.value} {quest.statBoost.stat}
            </Text>
          )}
          <View style={styles.videoBadge}>
            <Ionicons name="play" size={10} color={Colors.brand.accent} />
            <Text style={styles.videoBadgeText}>Ver video</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.checkBtn, { borderColor: color }, quest.completed && { backgroundColor: color }]}
        onPress={(e) => {
          e.stopPropagation?.();
          if (!quest.completed) {
            onComplete(quest.id);
          }
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        disabled={quest.completed}
        activeOpacity={0.7}
      >
        {quest.completed ? (
          <Ionicons name="checkmark" size={16} color={Colors.text.inverse} />
        ) : null}
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  completed: {
    backgroundColor: 'rgba(16, 185, 129, 0.06)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.medium,
    marginBottom: 4,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: Colors.text.muted,
  },
  description: {
    color: Colors.text.secondary,
    fontSize: Fonts.sizes.sm,
    fontFamily: Fonts.regular,
    marginBottom: Spacing.xs,
  },
  rewards: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  xp: {
    color: Colors.brand.accent,
    fontSize: Fonts.sizes.xs,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  statBoost: {
    color: Colors.text.secondary,
    fontSize: Fonts.sizes.xs,
    fontFamily: Fonts.regular,
    textTransform: 'capitalize',
    fontVariant: ['tabular-nums'],
  },
  videoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
  },
  videoBadgeText: {
    color: Colors.brand.accent,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  checkBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
