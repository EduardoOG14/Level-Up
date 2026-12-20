import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import {
  ACHIEVEMENTS_LIST,
  type Achievement,
  type AchievementCategory,
} from '../../constants/achievements';
import { useAchievementStore } from '../../stores/achievementStore';
import { useUserStore } from '../../stores/userStore';

interface AchievementsModalProps {
  visible: boolean;
  onClose: () => void;
}

const CATEGORY_TABS: { key: AchievementCategory | 'all'; label: string; icon: string }[] = [
  { key: 'all', label: 'Todos', icon: 'grid-outline' },
  { key: 'progression', label: 'Nivel', icon: 'trending-up-outline' },
  { key: 'quests', label: 'Misiones', icon: 'checkmark-circle-outline' },
  { key: 'workouts', label: 'Circuitos', icon: 'barbell-outline' },
  { key: 'exercises', label: 'Técnica', icon: 'body-outline' },
  { key: 'discipline', label: 'Disciplina', icon: 'flame-outline' },
  { key: 'legendary', label: 'Leyendas', icon: 'star-outline' },
];

export function AchievementsModal({ visible, onClose }: AchievementsModalProps) {
  const insets = useSafeAreaInsets();
  const { user } = useUserStore();
  const { unlockedIds, isAllCompleted } = useAchievementStore();
  const [selectedCategory, setSelectedCategory] = useState<AchievementCategory | 'all'>('all');

  if (!visible) return null;

  const totalCount = ACHIEVEMENTS_LIST.length;
  const unlockedCount = unlockedIds.length;
  const isTranscendenceUnlocked = isAllCompleted();

  const filteredAchievements =
    selectedCategory === 'all'
      ? ACHIEVEMENTS_LIST
      : ACHIEVEMENTS_LIST.filter((a) => a.category === selectedCategory);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalBox,
            isTranscendenceUnlocked && styles.transcendenceBox,
            { paddingBottom: Math.max(20, insets.bottom) },
          ]}
        >
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, isTranscendenceUnlocked && styles.transcendenceTitle]}>
                {isTranscendenceUnlocked
                  ? 'Panteón del Monarca Supremo'
                  : 'Salón de logros'}
              </Text>
              <Text style={styles.headerSubtitle}>
                {isTranscendenceUnlocked
                  ? 'Trascendencia Absoluta alcanzada • 52 de 52 Logros Conquistados'
                  : `${unlockedCount} de ${totalCount} logros desbloqueados (${Math.round((unlockedCount / totalCount) * 100)}%)`}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* Menú Especial de Trascendencia (Si se completaron los 52 logros) */}
          {isTranscendenceUnlocked ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16 }}>
              <View style={styles.monarchCard}>
                <View style={styles.monarchCrownGlow}>
                  <Ionicons name="trophy-outline" size={28} color={Colors.accent.gold} />
                </View>
                <Text style={styles.monarchHeader}>Honor al Monarca Supremo</Text>
                <Text style={styles.monarchName}>{user?.name || 'Cazador'}</Text>
                <Text style={styles.monarchTribute}>
                  Has conquistado cada uno de los 52 desafíos del Sistema CORTEX. Tu constancia
                  inquebrantable, fuerza indómita y dedicación absoluta te han elevado por encima
                  de todo límite humano.
                </Text>

                <View style={styles.monarchStatRow}>
                  <View style={styles.monarchStatItem}>
                    <Text style={styles.monarchStatVal}>52 / 52</Text>
                    <Text style={styles.monarchStatLabel}>Logros Completos</Text>
                  </View>
                  <View style={styles.monarchStatItem}>
                    <Text style={styles.monarchStatVal}>RANGO SSS</Text>
                    <Text style={styles.monarchStatLabel}>Estado Vitalicio</Text>
                  </View>
                  <View style={styles.monarchStatItem}>
                    <Text style={styles.monarchStatVal}>100%</Text>
                    <Text style={styles.monarchStatLabel}>Disciplina</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.sectionHeader}>Vitrina de Hazañas Conquistadas</Text>

              {ACHIEVEMENTS_LIST.map((ach) => (
                <View key={ach.id} style={styles.monarchAchCard}>
                  <Ionicons name="ribbon-outline" size={20} color={Colors.accent.gold} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.monarchAchTitle}>{ach.title}</Text>
                    <Text style={styles.achDesc}>{ach.description}</Text>
                  </View>
                  <View style={styles.monarchBadge}>
                    <Ionicons name="checkmark" size={14} color={Colors.accent.green} />
                  </View>
                </View>
              ))}
            </ScrollView>
          ) : (
            <>
              {/* Barra de Progreso Global */}
              <View style={styles.globalProgressTrack}>
                <View
                  style={[
                    styles.globalProgressBar,
                    { width: `${Math.min(100, Math.round((unlockedCount / totalCount) * 100))}%` },
                  ]}
                />
              </View>

              {/* Categorías / Filtros */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
              >
                {CATEGORY_TABS.map((cat) => {
                  const isActive = selectedCategory === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      style={[styles.categoryTab, isActive && styles.categoryTabActive]}
                      onPress={() => setSelectedCategory(cat.key)}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={cat.icon as any}
                        size={14}
                        color={isActive ? Colors.text.inverse : Colors.text.secondary}
                      />
                      <Text style={[styles.categoryTabText, isActive && styles.categoryTabTextActive]}>
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Lista de Logros */}
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {filteredAchievements.map((ach) => {
                  const isUnlocked = unlockedIds.includes(ach.id);
                  return (
                    <View
                      key={ach.id}
                      style={[
                        styles.achievementCard,
                        isUnlocked && styles.achievementCardUnlocked,
                      ]}
                    >
                      <View style={[styles.emojiBox, isUnlocked && styles.emojiBoxUnlocked]}>
                        <Ionicons
                          name={isUnlocked ? 'ribbon-outline' : 'lock-closed-outline'}
                          size={18}
                          color={isUnlocked ? Colors.brand.primary : Colors.text.muted}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.achTitle,
                            isUnlocked && styles.achTitleUnlocked,
                          ]}
                        >
                          {ach.title}
                        </Text>
                        <Text style={styles.achDesc}>{ach.description}</Text>
                      </View>

                      <View style={[styles.rewardBadge, isUnlocked && styles.rewardBadgeUnlocked]}>
                        <Text style={[styles.rewardText, isUnlocked && styles.rewardTextUnlocked]}>
                          {isUnlocked ? 'Obtenido' : `+${ach.xpReward} XP`}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: Colors.bg.deepCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    maxHeight: '92%',
    gap: 12,
  },
  transcendenceBox: {
    borderColor: '#F59E0B',
    backgroundColor: Colors.bg.deepCard,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: 18,
    fontFamily: Fonts.bold,
  },
  transcendenceTitle: {
    color: Colors.accent.gold,
  },
  headerSubtitle: {
    color: Colors.text.secondary,
    fontSize: 12,
    marginTop: 4,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
    marginLeft: 10,
  },
  globalProgressTrack: {
    height: 6,
    backgroundColor: Colors.bg.elevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  globalProgressBar: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 3,
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg.card,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryTabActive: {
    backgroundColor: Colors.brand.primary,
    borderColor: Colors.brand.primary,
  },
  categoryTabText: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  categoryTabTextActive: {
    color: Colors.text.inverse,
    fontFamily: Fonts.bold,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A0F1A',
    borderRadius: Radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  achievementCardUnlocked: {
    borderColor: Colors.borderAccent,
    backgroundColor: Colors.bg.elevated,
  },
  emojiBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiBoxUnlocked: {
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  achEmoji: {
    fontSize: 20,
  },
  achTitle: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  achTitleUnlocked: {
    color: '#F8FAFC',
  },
  achDesc: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 2,
    lineHeight: 15,
  },
  rewardBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg.elevated,
  },
  rewardBadgeUnlocked: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  rewardText: {
    color: Colors.text.secondary,
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  rewardTextUnlocked: {
    color: '#10B981',
  },
  // Panteón del Monarca
  monarchCard: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },
  monarchCrownGlow: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  monarchCrown: {
    fontSize: 32,
  },
  monarchHeader: {
    color: Colors.accent.gold,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    textAlign: 'center',
  },
  monarchName: {
    color: Colors.text.primary,
    fontSize: 22,
    fontFamily: Fonts.semibold,
  },
  monarchTribute: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  monarchStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    borderRadius: 12,
    padding: 10,
    marginTop: 6,
  },
  monarchStatItem: {
    alignItems: 'center',
  },
  monarchStatVal: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: 'bold',
  },
  monarchStatLabel: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 2,
  },
  sectionHeader: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 8,
  },
  monarchAchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    gap: 12,
  },
  monarchAchTitle: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: 'bold',
  },
  monarchBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monarchBadgeText: {
    color: Colors.text.inverse,
    fontWeight: 'bold',
    fontSize: 13,
  },
});
