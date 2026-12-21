import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Fonts, Radius, Spacing } from '../../constants/theme';
import { getBossImageSource } from '../../constants/bosses';
import { useShadowArmyStore, ShadowArmySoldier } from '../../stores/shadowArmyStore';
import { Haptics } from '../../services/haptics';

interface ShadowArmyModalProps {
  visible: boolean;
  onClose: () => void;
  uid: string;
}

export function ShadowArmyModal({ visible, onClose, uid }: ShadowArmyModalProps) {
  const insets = useSafeAreaInsets();
  const { soldiers, equippedShadowId, equipShadow, unequipShadow } = useShadowArmyStore();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (!visible) return null;

  const equippedSoldier = soldiers.find((s) => s.bossId === equippedShadowId);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { paddingBottom: Math.max(Spacing.md, insets.bottom) }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconBox}>
                <Ionicons name="skull" size={18} color="#C084FC" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Ejército de sombras</Text>
                <Text style={styles.headerSub}>
                  {soldiers.length} Monarcas y bestias extraídas
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          {/* Sombra Activa / Comandante Equipado */}
          {equippedSoldier ? (
            <View style={styles.equippedCard}>
              <View style={styles.equippedHeader}>
                <Ionicons name="shield-checkmark" size={13} color={Colors.brand.secondary} />
                <Text style={styles.equippedBadgeText}>Sombra comandante activa</Text>
              </View>
              <View style={styles.equippedBody}>
                <Ionicons name="skull-outline" size={24} color={Colors.brand.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.equippedName}>{equippedSoldier.shadowTitle}</Text>
                  <Text style={styles.equippedBuff}>{equippedSoldier.buffDescription}</Text>
                </View>
                <TouchableOpacity
                  style={styles.unequipBtn}
                  onPress={() => unequipShadow(uid)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.unequipBtnText}>Desequipar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.noEquippedCard}>
              <Ionicons name="alert-circle-outline" size={16} color="#94A3B8" />
              <Text style={styles.noEquippedText}>
                No tienes ninguna sombra equipada. Elige una abajo para activar su buff pasivo en combate.
              </Text>
            </View>
          )}

          {/* Lista de Sombras Extraídas */}
          <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            {soldiers.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="moon-outline" size={32} color={Colors.text.muted} />
                <Text style={styles.emptyTitle}>Ninguna sombra en tus filas</Text>
                <Text style={styles.emptyDesc}>
                  Derrota a los Monarcas Semanales en la Torre de Jefes para usar «Surge» y extraer sus sombras con buffs pasivos permanentes.
                </Text>
              </View>
            ) : (
              soldiers.map((soldier) => {
                const isEquipped = soldier.bossId === equippedShadowId;

                return (
                  <View
                    key={soldier.bossId}
                    style={[styles.soldierCard, isEquipped && styles.soldierCardEquipped]}
                  >
                    <View style={styles.soldierTop}>
                      {(() => {
                        const soldierImageSource = getBossImageSource(soldier.bossId, soldier.imageUrl);
                        return soldierImageSource && !failedImages[soldier.bossId] ? (
                          <ExpoImage
                            source={soldierImageSource}
                            style={styles.soldierAvatar}
                            contentFit="cover"
                            contentPosition={{ top: '20%' }}
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [soldier.bossId]: true }))
                            }
                          />
                        ) : (
                          <View style={styles.soldierAvatarPlaceholder}>
                            <Ionicons name="skull-outline" size={22} color={Colors.brand.secondary} />
                          </View>
                        );
                      })()}

                      <View style={{ flex: 1 }}>
                        <View style={styles.soldierNameRow}>
                          <Text style={styles.soldierName}>{soldier.shadowTitle}</Text>
                          <View style={styles.gradeBadge}>
                            <Text style={styles.gradeBadgeText}>{soldier.grade.toUpperCase()}</Text>
                          </View>
                        </View>
                        <Text style={styles.soldierOriginalName}>Origen: {soldier.name}</Text>
                        <Text style={styles.soldierBuffText}>{soldier.buffDescription}</Text>
                      </View>
                    </View>

                    <View style={styles.soldierFooter}>
                      <Text style={styles.extractedDateText}>
                        Extraído: {new Date(soldier.extractedAt).toLocaleDateString('es-ES')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.equipBtn, isEquipped && styles.equipBtnActive]}
                        onPress={() => {
                          if (isEquipped) {
                            unequipShadow(uid);
                          } else {
                            equipShadow(soldier.bossId, uid);
                          }
                        }}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={isEquipped ? 'checkmark-circle' : 'flash-outline'}
                          size={13}
                          color={isEquipped ? '#10B981' : Colors.text.inverse}
                        />
                        <Text style={[styles.equipBtnText, isEquipped && styles.equipBtnTextActive]}>
                          {isEquipped ? 'EQUIPADO' : 'EQUIPAR'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 17, 0.94)',
    justifyContent: 'flex-end',
  },
  card: {
    height: '85%',
    backgroundColor: Colors.bg.deepCard,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1.5,
    borderColor: '#C084FC',
    padding: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(192, 132, 252, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.3)',
  },
  headerTitle: {
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
  },
  headerSub: {
    color: '#C084FC',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  equippedCard: {
    backgroundColor: 'rgba(192, 132, 252, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192, 132, 252, 0.35)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
  },
  equippedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  equippedBadgeText: {
    color: Colors.brand.secondary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  equippedBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  equippedEmoji: {
    fontSize: 24,
  },
  equippedName: {
    color: Colors.text.primary,
    fontSize: 14,
    fontFamily: Fonts.semibold,
  },
  equippedBuff: {
    color: Colors.brand.primary,
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  unequipBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    minHeight: 34,
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  unequipBtnText: {
    color: Colors.text.muted,
    fontSize: 10,
    fontFamily: Fonts.bold,
  },
  noEquippedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  noEquippedText: {
    color: '#94A3B8',
    fontSize: 11,
    flex: 1,
    lineHeight: 15,
  },
  listContent: {
    gap: 10,
    paddingBottom: 40,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    marginBottom: 8,
  },
  emptyDesc: {
    color: Colors.text.muted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  soldierCard: {
    backgroundColor: Colors.bg.deepCard,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 12,
  },
  soldierCardEquipped: {
    borderColor: '#C084FC',
    backgroundColor: 'rgba(192, 132, 252, 0.06)',
  },
  soldierTop: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  soldierAvatar: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.bg.card,
  },
  soldierAvatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldierNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  soldierName: {
    color: Colors.text.primary,
    fontSize: 14,
    fontFamily: Fonts.semibold,
    flex: 1,
  },
  gradeBadge: {
    backgroundColor: 'rgba(192, 132, 252, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  gradeBadgeText: {
    color: Colors.brand.secondary,
    fontSize: 10,
    fontFamily: Fonts.semibold,
  },
  soldierOriginalName: {
    color: Colors.text.muted,
    fontSize: 10.5,
    fontFamily: Fonts.regular,
    marginTop: 1,
  },
  soldierBuffText: {
    color: Colors.brand.primary,
    fontSize: 11,
    fontFamily: Fonts.bold,
    marginTop: 4,
  },
  soldierFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  extractedDateText: {
    color: Colors.text.muted,
    fontSize: 10,
    fontFamily: Fonts.regular,
  },
  equipBtn: {
    backgroundColor: Colors.brand.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: Radius.full,
  },
  equipBtnActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  equipBtnText: {
    color: Colors.text.inverse,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  equipBtnTextActive: {
    color: '#10B981',
  },
});
