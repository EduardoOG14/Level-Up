import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { Haptics } from '../../services/haptics';

interface RaidClearModalProps {
  visible: boolean;
  onClose: () => void;
  bossName: string;
  bossTitle: string;
  rankBadge: string;
  bossImageUrl?: string;
  hunterName: string;
  hunterLevel: number;
  xpEarned: number;
  totalTimeMinutes: number;
  streakDays: number;
  dateStr?: string;
  isBossRaid?: boolean;
}

export function RaidClearShareModal({
  visible,
  onClose,
  bossName,
  bossTitle,
  rankBadge,
  bossImageUrl,
  hunterName,
  hunterLevel,
  xpEarned,
  totalTimeMinutes,
  streakDays,
  dateStr,
  isBossRaid = true,
}: RaidClearModalProps) {
  if (!visible) return null;

  const now = dateStr || new Date().toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const bannerStatus = isBossRaid ? 'Monarca Aniquilado' : 'Circuito Conquistado';

  const handleShare = async () => {
    Haptics.medium();
    const shareText =
      `⚔️ ¡MAZMORRA CONQUISTADA EN LEVEL UP! 🏆\n\n` +
      `${isBossRaid ? '👑 Monarca Derrotado' : '⚡ Protocolo Superado'}: ${bossName} (${rankBadge})\n` +
      `👤 Cazador: ${hunterName} • Nivel ${hunterLevel}\n` +
      `⚡ Recompensa: +${xpEarned} XP\n` +
      `🔥 Racha Implacable: ${streakDays} Días\n` +
      `⏱️ Tiempo de Asalto: ${totalTimeMinutes} min\n` +
      `📅 Fecha: ${now}\n\n` +
      `¡Entrena con el Sistema de Cazadores Level Up! Descarga la app y sube de rango.`;

    try {
      await Share.share({
        message: shareText,
        title: `Victoria de Cazador - ${bossName}`,
      });
    } catch {
      // Ignorar cancelaciones
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.md }}
          showsVerticalScrollIndicator={false}
          style={{ width: '100%' }}
        >
        <View style={styles.cardContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.badgeClear}>
              <Ionicons name="shield-checkmark" size={14} color="#10B981" />
              <Text style={styles.badgeClearText}>RAID CLEAR • PROTOCOLO CONCLUIDO</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Tarjeta Visual de Poster Anime */}
          <View style={styles.poster}>
            {bossImageUrl ? (
              <ExpoImage
                source={{ uri: bossImageUrl }}
                style={styles.bossImage}
                contentFit="cover"
              />
            ) : (
              <View style={[styles.bossImage, { backgroundColor: Colors.bg.elevated }]} />
            )}

            <View style={styles.posterGradientOverlay}>
              <View style={styles.bossRankTag}>
                <Text style={styles.bossRankTagText}>{rankBadge}</Text>
              </View>

              <Text style={styles.bossName}>{bossName}</Text>
              <Text style={styles.bossTitle}>{bossTitle}</Text>

              <View style={styles.conqueredBanner}>
                <Text style={styles.conqueredBannerText}>{bannerStatus}</Text>
              </View>
            </View>
          </View>

          {/* Estadísticas de la Victoria */}
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>CAZADOR</Text>
              <Text style={styles.statValue} numberOfLines={1}>{hunterName}</Text>
              <Text style={styles.statSub}>Nivel {hunterLevel}</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statLabel}>EXPERIENCIA</Text>
              <Text style={[styles.statValue, { color: '#F59E0B' }]}>+{xpEarned} XP</Text>
              <Text style={styles.statSub}>Fuerza & Rango</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statLabel}>DURACIÓN</Text>
              <Text style={styles.statValue}>{totalTimeMinutes} min</Text>
              <Text style={styles.statSub}>Intensidad 100%</Text>
            </View>

            <View style={styles.statBox}>
              <Text style={styles.statLabel}>RACHA</Text>
              <Text style={[styles.statValue, { color: '#EF4444' }]}>🔥 {streakDays}d</Text>
              <Text style={styles.statSub}>Pacto Intacto</Text>
            </View>
          </View>

          {/* Botón Compartir */}
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare} activeOpacity={0.85}>
            <Ionicons name="share-social-outline" size={18} color={Colors.text.inverse} />
            <Text style={styles.shareBtnText}>Compartir Hazaña de Combate</Text>
          </TouchableOpacity>
        </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
  },
  cardContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.brand.primary,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  badgeClear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  badgeClearText: {
    color: '#10B981',
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.4,
  },
  closeBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    width: '100%',
    height: 180,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: Colors.bg.card,
    marginBottom: Spacing.md,
  },
  bossImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  posterGradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7, 10, 20, 0.65)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  bossRankTag: {
    backgroundColor: '#EF4444',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 4,
  },
  bossRankTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.5,
  },
  bossName: {
    color: '#F8FAFC',
    fontSize: 18,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.3,
  },
  bossTitle: {
    color: '#94A3B8',
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
    marginBottom: 6,
  },
  conqueredBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    borderWidth: 1,
    borderColor: '#10B981',
    borderRadius: Radius.sm,
    paddingVertical: 3,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },
  conqueredBannerText: {
    color: '#10B981',
    fontSize: 11,
    fontFamily: Fonts.extrabold,
    letterSpacing: 0.6,
  },
  statsGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.md,
  },
  statBox: {
    width: '48%',
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statLabel: {
    color: Colors.text.muted,
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.3,
  },
  statValue: {
    color: '#F8FAFC',
    fontSize: 14,
    fontFamily: Fonts.extrabold,
    marginTop: 2,
  },
  statSub: {
    color: '#94A3B8',
    fontSize: 11,
    fontFamily: Fonts.regular,
    marginTop: 1,
  },
  shareBtn: {
    width: '100%',
    minHeight: 48,
    backgroundColor: Colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radius.full,
    shadowColor: Colors.brand.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  shareBtnText: {
    color: Colors.text.inverse,
    fontSize: 13,
    fontFamily: Fonts.extrabold,
  },
});
