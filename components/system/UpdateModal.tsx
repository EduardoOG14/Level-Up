import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUpdateStore } from '../../stores/updateStore';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';

export function UpdateModal() {
  const {
    isModalVisible,
    updateInfo,
    isDownloading,
    downloadProgress,
    downloadProgressText,
    isInstalling,
    downloadError,
    dismissModal,
    startInAppUpdate,
    downloadLatestApk,
  } = useUpdateStore();

  if (!isModalVisible || !updateInfo) return null;

  return (
    <Modal
      visible={isModalVisible}
      transparent
      animationType="fade"
      onRequestClose={dismissModal}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalBox, { borderColor: Colors.borderAccent }]}>
          {/* Header del Sistema */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.iconSquircle}>
                <Ionicons
                  name={isInstalling ? 'checkmark-circle' : 'cloud-download'}
                  size={20}
                  color={isInstalling ? Colors.accent.green : Colors.brand.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.systemTag}>
                  {isInstalling
                    ? 'Sistema: Instalador activo'
                    : isDownloading
                    ? 'Sistema: Descargando actualización'
                    : 'Sistema: Actualización disponible'}
                </Text>
                <Text style={styles.systemSub}>Actualización directa en la app</Text>
              </View>
            </View>
          </View>

          {/* Comparativa de Versión */}
          <View style={styles.versionCompareCard}>
            <View style={styles.versionBox}>
              <Text style={styles.versionBoxLabel}>VERSIÓN ACTUAL</Text>
              <Text style={styles.versionBoxVal}>v{updateInfo.currentVersion}</Text>
            </View>

            <View style={styles.arrowBox}>
              <Ionicons name="arrow-forward" size={18} color={Colors.brand.primary} />
            </View>

            <View style={[styles.versionBox, styles.versionBoxNew]}>
              <Text style={[styles.versionBoxLabel, { color: '#10B981' }]}>NUEVA VERSIÓN</Text>
              <Text style={[styles.versionBoxVal, { color: '#10B981' }]}>v{updateInfo.latestVersion}</Text>
            </View>
          </View>

          {/* Título de la Release y Notas de Versión */}
          <View style={styles.notesContainer}>
            <Text style={styles.releaseTitle}>{updateInfo.releaseTitle}</Text>
            <ScrollView style={styles.notesScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.notesText}>{updateInfo.releaseNotes}</Text>
            </ScrollView>
          </View>

          {/* Barra de Progreso Holográfica en Descarga */}
          {isDownloading && (
            <View style={styles.progressContainer}>
              <View style={styles.progressHeader}>
                <View style={styles.downloadStatusRow}>
                  <ActivityIndicator size="small" color={Colors.brand.primary} />
                  <Text style={styles.progressStatusText}>DESCARGANDO PARCHE CORTEX...</Text>
                </View>
                <Text style={styles.progressPercentText}>{Math.round(downloadProgress * 100)}%</Text>
              </View>

              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(5, Math.round(downloadProgress * 100))}%` },
                  ]}
                />
              </View>

              <Text style={styles.progressBytesText}>
                {downloadProgressText || 'Descargando datos...'}
              </Text>
            </View>
          )}

          {/* Estado de Instalación Lanzada */}
          {isInstalling && (
            <View style={styles.installingContainer}>
              <Ionicons name="shield-checkmark" size={20} color="#10B981" />
              <View style={{ flex: 1 }}>
                <Text style={styles.installingTitle}>Instalador nativo ejecutándose</Text>
                <Text style={styles.installingSubtitle}>
                  Confirma la actualización en el cuadro del sistema. Tus datos no se perderán.
                </Text>
              </View>
            </View>
          )}

          {/* Mensaje de Error en caso de falla */}
          {!!downloadError && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{downloadError}</Text>
            </View>
          )}

          {/* Indicador de Seguridad Local */}
          {!isDownloading && !isInstalling && (
            <View style={styles.safetyBadgeRow}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#10B981" />
              <Text style={styles.safetyBadgeText}>
                Sin páginas externas: Se descarga e instala directamente desde tu dispositivo.
              </Text>
            </View>
          )}

          {/* Botones de Acción Tácticos */}
          <View style={styles.actionsContainer}>
            {isDownloading ? (
              <View style={[styles.downloadBtn, styles.downloadBtnActive]}>
                <ActivityIndicator size="small" color={Colors.text.inverse} />
                <Text style={styles.downloadBtnText}>
                  Descargando... {Math.round(downloadProgress * 100)}%
                </Text>
              </View>
            ) : isInstalling ? (
              <>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={startInAppUpdate}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={18} color={Colors.text.inverse} />
                  <Text style={styles.downloadBtnText}>Reabrir Instalador</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.postponeBtn}
                  onPress={dismissModal}
                  activeOpacity={0.7}
                >
                  <Text style={styles.postponeBtnText}>Cerrar</Text>
                </TouchableOpacity>
              </>
            ) : downloadError ? (
              <>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={startInAppUpdate}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={18} color={Colors.text.inverse} />
                  <Text style={styles.downloadBtnText}>Reintentar en la App</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.secondaryBtn}
                  onPress={downloadLatestApk}
                  activeOpacity={0.7}
                >
                  <Text style={styles.secondaryBtnText}>Abrir descarga en navegador</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.postponeBtn}
                  onPress={dismissModal}
                  activeOpacity={0.7}
                >
                  <Text style={styles.postponeBtnText}>Recordar más tarde</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={startInAppUpdate}
                  activeOpacity={0.8}
                >
                  <Ionicons name="flash" size={18} color={Colors.text.inverse} />
                  <Text style={styles.downloadBtnText}>Actualizar Directo en la App</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.postponeBtn}
                  onPress={dismissModal}
                  activeOpacity={0.7}
                >
                  <Text style={styles.postponeBtnText}>Recordar más tarde</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.base,
  },
  modalBox: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  header: {
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconSquircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  systemTag: {
    color: Colors.brand.primary,
    fontSize: 13,
    fontFamily: Fonts.semibold,
  },
  systemSub: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginTop: 2,
  },
  versionCompareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.025)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    gap: 10,
  },
  versionBox: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  versionBoxNew: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  versionBoxLabel: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  versionBoxVal: {
    color: Colors.text.primary,
    fontSize: 16,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  arrowBox: {
    paddingHorizontal: 4,
  },
  notesContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    maxHeight: 120,
    gap: 6,
  },
  releaseTitle: {
    color: '#F8FAFC',
    fontSize: 12.5,
    fontWeight: 'bold',
  },
  notesScroll: {
    maxHeight: 85,
  },
  notesText: {
    color: '#94A3B8',
    fontSize: 11.5,
    lineHeight: 17,
  },
  progressContainer: {
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  downloadStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressStatusText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  progressPercentText: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontFamily: Fonts.semibold,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.brand.primary,
    borderRadius: 4,
  },
  progressBytesText: {
    color: Colors.text.muted,
    fontSize: 10.5,
    fontFamily: Fonts.regular,
    textAlign: 'right',
  },
  installingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  installingTitle: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: 'bold',
  },
  installingSubtitle: {
    color: '#94A3B8',
    fontSize: 10.5,
    lineHeight: 14,
    marginTop: 2,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 11,
    flex: 1,
  },
  safetyBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  safetyBadgeText: {
    flex: 1,
    color: '#10B981',
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 14,
  },
  actionsContainer: {
    gap: 8,
    marginTop: 4,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: Radius.full,
  },
  downloadBtnActive: {
    backgroundColor: Colors.brand.secondary,
  },
  downloadBtnText: {
    color: Colors.text.inverse,
    fontSize: 14,
    fontFamily: Fonts.semibold,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    paddingVertical: 10,
  },
  secondaryBtnText: {
    color: Colors.brand.primary,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
    textDecorationLine: 'underline',
  },
  postponeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    paddingVertical: 10,
  },
  postponeBtnText: {
    color: Colors.text.muted,
    fontSize: 11.5,
    fontFamily: Fonts.semibold,
  },
});
