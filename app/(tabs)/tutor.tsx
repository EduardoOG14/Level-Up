import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator, Animated, Keyboard
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SafeScreen } from '../../components/ui/SafeScreen';
import { sendMessageToTutor, type ChatMessage, type UserContext } from '../../services/gemini';
import { useUserStore } from '../../stores/userStore';
import { useSmartwatchStore } from '../../stores/smartwatchStore';
import { useWaterStore } from '../../stores/waterStore';
import { useTitleStore } from '../../stores/titleStore';
import { usePenaltyStore } from '../../stores/penaltyStore';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { CortexAvatar } from '../../components/ai/CortexAvatar';
import { useCortexEnergyStore } from '../../stores/cortexEnergyStore';
import { CortexKeyModal } from '../../components/ai/CortexKeyModal';
import { Ionicons } from '@expo/vector-icons';

interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

const QUICK_ACTIONS = [
  { label: 'Rutina de combate', message: 'CORTEX, formula una sesión de entrenamiento adaptada a mis atributos actuales.' },
  { label: 'Nutrición y proteína', message: 'CORTEX, analiza mi perfil y dame las directivas de nutrición y proteína para hoy.' },
  { label: 'Diagnóstico de stats', message: 'CORTEX, evalúa mis stats de Fuerza, Agilidad y Vitalidad para detectar mi punto débil.' },
  { label: 'Recuperación neural', message: 'Siento fatiga acumulada. Dame una estrategia de recuperación activa.' },
];

export default function TutorScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useUserStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'model',
      content: `Enlace neural establecido, ${user?.name || 'Cazador'}.\n\nSoy CORTEX, tu guía de entrenamiento y nutrición. Estoy conectada a tu telemetría física, tus stats y tu historial.\n\n¿Cuál es tu objetivo para la sesión de hoy?`,
      timestamp: new Date(),
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === '0'
          ? {
              ...m,
              content: `Enlace neural establecido, ${user?.name || 'Cazador'}.\n\nSoy CORTEX, tu guía de entrenamiento y nutrición. Estoy conectada a tu telemetría física, tus stats y tu historial.\n\n¿Cuál es tu objetivo para la sesión de hoy?`,
            }
          : m
      )
    );
  }, [user?.name]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<any>(null);

  const { brand: watchBrand, deviceName: watchDeviceName, isConnected: isWatchConnected, metrics: watchMetrics } = useSmartwatchStore();
  const { currentMl, targetMl } = useWaterStore();
  const { currentTitle } = useTitleStore();
  const { isPenaltyActive } = usePenaltyStore();
  const { dailyManaRemaining, isUnlimited, initialize: initEnergy } = useCortexEnergyStore();
  const [showKeyModal, setShowKeyModal] = useState(false);

  useEffect(() => {
    initEnergy();
  }, [initEnergy]);

  const userContext: UserContext | null = user
    ? {
        name: user.name,
        level: user.level,
        rank: user.rank,
        totalXP: user.totalXP,
        stats: user.stats,
        streak: user.streak,
        goals: user.goals,
        fitnessLevel: user.fitnessLevel,
        equipment: user.equipment,
        age: user.age,
        weight: user.weight,
        height: user.height,
        gender: user.gender,
        kneeFriendly: user.kneeFriendly,
        bmi: user.weight && user.height ? user.weight / Math.pow(user.height / 100, 2) : undefined,
        activeTitle: currentTitle?.name,
        penaltyActive: isPenaltyActive,
        waterIntakeMl: currentMl,
        waterTargetMl: targetMl,
        smartwatch: isWatchConnected && watchBrand ? {
          brand: watchBrand,
          deviceName: watchDeviceName || watchBrand,
          steps: watchMetrics.steps,
          stepGoal: watchMetrics.stepGoal,
          heartRate: watchMetrics.currentHeartRate,
          restingHeartRate: watchMetrics.restingHeartRate,
          activeCalories: watchMetrics.activeCalories,
          sleepHours: watchMetrics.sleepHours,
          readinessScore: watchMetrics.readinessScore,
          stressLevel: watchMetrics.stressLevel,
        } : undefined,
      }
    : null;

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  }, [messages]);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => sub.remove();
  }, []);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !userContext || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const history: ChatMessage[] = messages
        .filter((m) => m.id !== '0')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const response = await sendMessageToTutor(text, userContext, history);

      const cortexMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, cortexMsg]);
    } catch (err: any) {
      if (err?.message === 'NO_API_KEY') {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'model',
            content:
              'Clave de enlace neural no configurada.\n\nNo hay una clave API de Google Gemini activa en este dispositivo. Toca el botón superior de maná para vincular tu clave gratuita de Google AI Studio.',
            timestamp: new Date(),
          },
        ]);
        setShowKeyModal(true);
      } else if (err?.message === 'MANA_DEPLETED') {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'model',
            content:
              'Maná neural agotado por hoy (0/5).\n\nSe recargará automáticamente a medianoche. Si prefieres consultas ilimitadas sin coste, toca el botón superior para vincular tu propia clave de Google Gemini.',
            timestamp: new Date(),
          },
        ]);
        setShowKeyModal(true);
      } else if (err?.message === 'INVALID_PERSONAL_KEY') {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'model',
            content:
              'Error de autenticación neural.\n\nTu clave personal de Google Gemini no fue aceptada o ha expirado. Toca el botón superior para verificarla o actualizarla.',
            timestamp: new Date(),
          },
        ]);
        setShowKeyModal(true);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'model',
            content: 'No se pudo conectar con CORTEX en este momento. Verifica tu conexión e inténtalo de nuevo.',
            timestamp: new Date(),
          },
        ]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeScreen style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <CortexAvatar size="md" showPulse={false} />
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <View style={styles.titleRow}>
            <Text style={styles.cortexName}>CORTEX</Text>
            <View style={styles.tag}>
              <View style={styles.statusDot} />
              <Text style={styles.tagText}>En línea</Text>
            </View>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>Enlace neural táctico</Text>
          </View>
        </View>

        {/* Botón de Maná / Modo Ilimitado */}
        <TouchableOpacity
          style={isUnlimited ? styles.manaBadgeUnlimited : styles.manaBadgeStandard}
          onPress={() => setShowKeyModal(true)}
          activeOpacity={0.75}
        >
          <Ionicons
            name={isUnlimited ? 'key-outline' : 'flash-outline'}
            size={14}
            color={isUnlimited ? Colors.brand.gold : Colors.brand.primary}
          />
          <Text style={isUnlimited ? styles.manaBadgeUnlimitedText : styles.manaBadgeStandardText}>
            {isUnlimited ? 'Ilimitado' : `${dailyManaRemaining}/5 maná`}
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          style={styles.messageList}
          contentContainerStyle={styles.messageListContent}
        >
          {messages.map((msg) => (
            <View key={msg.id} style={[styles.bubble, msg.role === 'user' ? styles.userBubble : styles.cortexBubble]}>
              {msg.role === 'model' && (
                <View style={styles.avatarMini}>
                  <CortexAvatar size="sm" showPulse={false} />
                </View>
              )}
              <View style={[styles.bubbleContent, msg.role === 'user' ? styles.userContent : styles.cortexContent]}>
                <Text style={[styles.bubbleText, msg.role === 'user' && styles.userText]}>
                  {msg.content}
                </Text>
                <Text style={[styles.bubbleTime, msg.role === 'user' && styles.userTimeText]}>{formatTime(msg.timestamp)}</Text>
              </View>
            </View>
          ))}
          {isLoading && (
            <View style={[styles.bubble, styles.cortexBubble]}>
              <View style={styles.avatarMini}>
                <CortexAvatar size="sm" showPulse={true} />
              </View>
              <View style={[styles.bubbleContent, styles.cortexContent]}>
                <ActivityIndicator size="small" color={Colors.brand.primary} />
                <Text style={styles.typingText}>CORTEX procesando telemetría neural...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Quick Actions */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickActions}
          contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Spacing.base }}
        >
          {QUICK_ACTIONS.map((qa) => (
            <TouchableOpacity
              key={qa.label}
              style={styles.quickBtn}
              onPress={() => sendMessage(qa.message)}
              disabled={isLoading}
            >
              <Text style={styles.quickBtnText}>{qa.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {!isUnlimited && dailyManaRemaining <= 0 && (
          <TouchableOpacity
            style={styles.depletedBanner}
            onPress={() => setShowKeyModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="key-outline" size={14} color="#F59E0B" />
            <Text style={styles.depletedBannerText}>
              0/5 Maná hoy • Toca aquí para vincular clave gratuita de Gemini
            </Text>
          </TouchableOpacity>
        )}

        {/* Input */}
        <View style={[styles.inputArea, { paddingBottom: Math.max(Spacing.base, insets.bottom + 4) }]}>
          <TextInput
            style={styles.textInput}
            placeholder="Consulta o directiva a CORTEX..."
            placeholderTextColor={Colors.text.muted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || isLoading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
          >
            <Ionicons name="arrow-up" size={20} color={Colors.text.inverse} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <CortexKeyModal
        visible={showKeyModal}
        onClose={() => setShowKeyModal(false)}
      />
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.bg.deepCard,
  },
  manaBadgeUnlimited: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  manaBadgeUnlimitedText: {
    color: Colors.brand.gold,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  manaBadgeStandard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  manaBadgeStandardText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.medium,
    fontVariant: ['tabular-nums'],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cortexName: {
    color: Colors.text.primary,
    fontSize: Fonts.sizes.lg,
    fontFamily: Fonts.semibold,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.elevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagText: {
    color: Colors.brand.success,
    fontSize: 12,
    fontFamily: Fonts.medium,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.brand.success },
  statusText: { color: Colors.text.secondary, fontSize: 12, fontFamily: Fonts.regular },
  messageList: { flex: 1 },
  messageListContent: { padding: Spacing.base, gap: Spacing.md },
  bubble: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-end' },
  userBubble: { flexDirection: 'row-reverse' },
  cortexBubble: {},
  avatarMini: {
    marginBottom: 4,
  },
  bubbleContent: {
    maxWidth: '82%',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 4,
  },
  userContent: {
    backgroundColor: Colors.brand.primary,
    borderBottomRightRadius: 4,
  },
  cortexContent: {
    backgroundColor: Colors.bg.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bubbleText: { color: Colors.text.primary, fontSize: 14, lineHeight: 20, fontFamily: Fonts.regular },
  userText: { color: Colors.text.inverse, fontFamily: Fonts.medium },
  bubbleTime: { color: Colors.text.muted, fontSize: 12, fontFamily: Fonts.regular, alignSelf: 'flex-end', fontVariant: ['tabular-nums'] },
  userTimeText: { color: 'rgba(7, 8, 13, 0.7)', fontFamily: Fonts.regular, fontVariant: ['tabular-nums'] },
  typingText: { color: Colors.brand.primary, fontSize: 12, fontFamily: Fonts.medium, marginLeft: Spacing.xs },
  depletedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginHorizontal: Spacing.base,
    marginBottom: Spacing.xs,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  depletedBannerText: {
    color: '#F59E0B',
    fontSize: 11,
    fontFamily: Fonts.bold,
  },
  quickActions: { maxHeight: 44, marginBottom: Spacing.sm },
  quickBtn: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
  },
  quickBtnText: { color: Colors.text.primary, fontSize: 12, fontFamily: Fonts.medium },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: Spacing.base,
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bg.secondary,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    color: Colors.text.primary,
    fontSize: Fonts.sizes.sm,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
