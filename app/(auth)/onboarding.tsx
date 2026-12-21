import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
} from 'react-native';
import { SafeScreen } from '../../components/ui/SafeScreen';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore, createUserProfile } from '../../stores/userStore';
import { useToastStore } from '../../stores/toastStore';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { renderAvatarContent, PRESET_AVATARS } from '../../components/ui/Avatar';

const GOALS: Array<{ id: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { id: 'build_muscle', label: 'Ganar músculo', icon: 'barbell-outline' },
  { id: 'lose_weight', label: 'Perder grasa', icon: 'flame-outline' },
  { id: 'stay_active', label: 'Mantenerme activo', icon: 'flash-outline' },
  { id: 'flexibility', label: 'Flexibilidad y movilidad', icon: 'body-outline' },
];

const FITNESS_LEVELS: Array<{ id: string; label: string; desc: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { id: 'beginner', label: 'Principiante (Rango E)', desc: '0-6 meses entrenando o retomando', icon: 'leaf-outline' },
  { id: 'intermediate', label: 'Intermedio (Rango C)', desc: '6-24 meses entrenando con regularidad', icon: 'trending-up-outline' },
  { id: 'advanced', label: 'Avanzado (Rango A)', desc: '2+ años de entrenamiento consistente', icon: 'ribbon-outline' },
];

const EQUIPMENT_OPTIONS: Array<{ id: string; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { id: 'none', label: 'Solo peso corporal', icon: 'body-outline' },
  { id: 'dumbbells', label: 'Mancuernas', icon: 'barbell-outline' },
  { id: 'barbell', label: 'Barra y discos', icon: 'barbell' },
  { id: 'resistance_band', label: 'Bandas elásticas', icon: 'resize-outline' },
  { id: 'pullup_bar', label: 'Barra de dominadas', icon: 'reorder-two-outline' },
  { id: 'gym', label: 'Gimnasio completo', icon: 'fitness-outline' },
];

const parseLocaleFloat = (raw: string): number => {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
};

export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useUserStore();
  const showToast = useToastStore((s) => s.showSystemToast);

  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState<string>(user?.avatar || 'preset:shadow_hunter');
  const [goals, setGoals] = useState<string[]>(user?.goals || ['stay_active']);
  const [fitnessLevel, setFitnessLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [equipment, setEquipment] = useState<string[]>(['none']);
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [kneeFriendly, setKneeFriendly] = useState(false);
  const [loading, setLoading] = useState(false);
  const submittingRef = useRef(false);

  // Botón físico Atrás retrocede de paso en lugar de cerrar la app
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step > 0) {
        setStep((s) => Math.max(0, s - 1));
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const toggleGoal = (id: string) => {
    setGoals((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  };

  const toggleEquipment = (id: string) => {
    setEquipment((prev) => {
      if (id === 'none') {
        return prev.includes('none') ? [] : ['none'];
      }
      const withoutNone = prev.filter((e) => e !== 'none');
      return withoutNone.includes(id)
        ? withoutNone.filter((e) => e !== id)
        : [...withoutNone, id];
    });
  };

  const handleNext = () => {
    if (step === 0) {
      if (!name.trim()) {
        showToast({
          tag: '[ DATO REQUERIDO ]',
          title: 'Ingresa tu nombre de Cazador',
          subtitle: 'El Sistema necesita tu identidad para comenzar',
          tone: 'gold',
        });
        return;
      }
    } else if (step === 1) {
      if (goals.length === 0) {
        showToast({
          tag: '[ CALIBRACIÓN ]',
          title: 'Elige al menos 1 objetivo',
          tone: 'gold',
        });
        return;
      }
    } else if (step === 2) {
      if (equipment.length === 0) {
        showToast({
          tag: '[ ARSENAL ]',
          title: 'Selecciona al menos una opción',
          tone: 'gold',
        });
        return;
      }
    }

    if (step < 3) {
      setStep((s) => s + 1);
    } else {
      handleFinish(false);
    }
  };

  const handleFinish = async (skipBiometrics = false) => {
    if (submittingRef.current) return;

    let validatedAge: number | undefined;
    let validatedWeight: number | undefined;
    let validatedHeight: number | undefined;

    if (!skipBiometrics) {
      if (age.trim()) {
        const parsedAge = parseInt(age.trim(), 10);
        if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 100) {
          showToast({
            tag: '[ BIOMETRÍA ]',
            title: 'Edad fuera de rango (10–100 años)',
            tone: 'danger',
          });
          return;
        }
        validatedAge = parsedAge;
      }

      if (weight.trim()) {
        const parsedWeight = parseLocaleFloat(weight);
        if (!Number.isFinite(parsedWeight) || parsedWeight < 25 || parsedWeight > 300) {
          showToast({
            tag: '[ BIOMETRÍA ]',
            title: 'Peso inválido (25–300 kg)',
            tone: 'danger',
          });
          return;
        }
        validatedWeight = Math.round(parsedWeight * 10) / 10;
      }

      if (height.trim()) {
        let parsedHeight = parseLocaleFloat(height);
        // Si el usuario ingresó estatura en metros (ej. 1.75), convertir automáticamente a cm
        if (Number.isFinite(parsedHeight) && parsedHeight >= 1.0 && parsedHeight <= 2.5) {
          parsedHeight = Math.round(parsedHeight * 100);
        }
        if (!Number.isFinite(parsedHeight) || parsedHeight < 100 || parsedHeight > 250) {
          showToast({
            tag: '[ BIOMETRÍA ]',
            title: 'Altura inválida (ej. 175 cm)',
            tone: 'danger',
          });
          return;
        }
        validatedHeight = Math.round(parsedHeight);
      }
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const finalGoals = goals.length > 0 ? goals : ['stay_active'];
      const finalEq = equipment.length > 0 ? equipment : ['none'];
      const profileData: any = {
        name: name.trim() || 'Cazador',
        avatar: avatar || 'preset:shadow_hunter',
        goals: finalGoals,
        fitnessLevel,
        equipment: finalEq,
        updatedAt: new Date().toISOString(),
      };
      if (validatedAge !== undefined) profileData.age = validatedAge;
      if (validatedWeight !== undefined) profileData.weight = validatedWeight;
      if (validatedHeight !== undefined) profileData.height = validatedHeight;

      const parsedW = validatedWeight || 70;
      const parsedH = (validatedHeight || 175) / 100;
      const computedBmi = parsedH > 0 ? parsedW / (parsedH * parsedH) : 22.8;

      profileData.kneeFriendly =
        kneeFriendly || (!skipBiometrics && (computedBmi >= 27.5 || parsedW >= 90));

      if (user) {
        await updateProfile(profileData);
      } else {
        await createUserProfile(undefined, profileData);
      }
      router.replace('/(tabs)');
    } catch {
      showToast({
        tag: '[ ERROR ]',
        title: 'No se pudo guardar tu perfil',
        subtitle: 'Inténtalo de nuevo',
        tone: 'danger',
      });
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeScreen style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flexContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.progressBar}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.progressDot, i <= step && styles.progressDotActive]} />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={styles.stepBox}>
              <View style={styles.systemTagPill}>
                <View style={styles.systemDot} />
                <Text style={styles.systemTagText}>Paso 1 de 4 · Inicio</Text>
              </View>

              <View style={styles.heroBadgeBox}>
                <View style={styles.avatarGlowWrapper}>
                  {renderAvatarContent(avatar, name, 84)}
                </View>
              </View>

              <View style={styles.presetsContainer}>
                <Text style={styles.presetsLabel}>Elige tu emblema táctico inicial:</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.presetsRow}
                >
                  {PRESET_AVATARS.map((p) => {
                    const isSelected = avatar === `preset:${p.id}`;
                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[
                          styles.presetPill,
                          { borderColor: isSelected ? p.color : Colors.border },
                          isSelected && { backgroundColor: p.color + '25' },
                        ]}
                        onPress={() => setAvatar(`preset:${p.id}`)}
                        activeOpacity={0.75}
                      >
                        <Ionicons name="shield-half-outline" size={16} color={isSelected ? p.color : Colors.text.secondary} />
                        <Text
                          style={[
                            styles.presetText,
                            isSelected && { color: p.color, fontFamily: Fonts.semibold },
                          ]}
                        >
                          {p.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <Text style={styles.stepTitle}>¿Cómo te llamarás?</Text>
              <Text style={styles.stepSubtitle}>
                El Sistema registrará tus estadísticas, rachas y rango bajo este nombre.
              </Text>

              <View style={styles.nameInputContainer}>
                <Text style={styles.inputLabel}>Nombre de usuario</Text>
                <TextInput
                  style={styles.nameTextInput}
                  placeholder="Ej. Sung Jin-Woo, Shadow, Alex..."
                  placeholderTextColor={Colors.text.muted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  maxLength={25}
                  returnKeyType="done"
                  onSubmitEditing={handleNext}
                />
                <Text style={styles.nameHint}>
                  100% local en tu dispositivo. Puedes subir foto real luego desde Cazador.
                </Text>
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={styles.stepBox}>
              <View style={styles.systemTagPill}>
                <View style={styles.systemDot} />
                <Text style={styles.systemTagText}>Paso 2 de 4 · Calibración</Text>
              </View>
              <Text style={styles.stepTitle}>Objetivo y Nivel</Text>
              <Text style={styles.stepSubtitle}>
                Selecciona tus metas e intensidad inicial
              </Text>

              <View style={styles.grid}>
                {GOALS.map((g) => {
                  const selected = goals.includes(g.id);
                  return (
                    <TouchableOpacity
                      key={g.id}
                      style={[styles.optionCard, selected && styles.optionSelected]}
                      onPress={() => toggleGoal(g.id)}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name={g.icon}
                        size={24}
                        color={selected ? Colors.brand.primary : Colors.text.secondary}
                      />
                      <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.subSectionLabel}>Nivel de experiencia</Text>
              {FITNESS_LEVELS.map((l) => {
                const selected = fitnessLevel === l.id;
                return (
                  <TouchableOpacity
                    key={l.id}
                    style={[styles.levelCard, selected && styles.optionSelected]}
                    onPress={() => setFitnessLevel(l.id as any)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={l.icon}
                      size={24}
                      color={selected ? Colors.brand.primary : Colors.text.secondary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.levelLabel, selected && styles.optionLabelSelected]}>
                        {l.label}
                      </Text>
                      <Text style={styles.levelDesc}>{l.desc}</Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={selected ? Colors.brand.primary : Colors.text.muted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepBox}>
              <View style={styles.systemTagPill}>
                <View style={styles.systemDot} />
                <Text style={styles.systemTagText}>Paso 3 de 4 · Arsenal</Text>
              </View>
              <Text style={styles.stepTitle}>Tu Equipamiento</Text>
              <Text style={styles.stepSubtitle}>CORTEX adaptará todos los ejercicios a lo que tienes disponible</Text>
              <View style={styles.grid}>
                {EQUIPMENT_OPTIONS.map((e) => {
                  const selected = equipment.includes(e.id);
                  return (
                    <TouchableOpacity
                      key={e.id}
                      style={[styles.optionCard, selected && styles.optionSelected]}
                      onPress={() => toggleEquipment(e.id)}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name={e.icon}
                        size={24}
                        color={selected ? Colors.brand.primary : Colors.text.secondary}
                      />
                      <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                        {e.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.jointToggleCard,
                  kneeFriendly && styles.jointToggleCardActive,
                ]}
                onPress={() => setKneeFriendly(!kneeFriendly)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={kneeFriendly ? 'shield-checkmark' : 'shield-outline'}
                  size={22}
                  color={kneeFriendly ? '#10B981' : Colors.text.muted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.jointToggleTitle, kneeFriendly && { color: '#10B981' }]}>
                    Rodillas Seguras (Sin impacto)
                  </Text>
                  <Text style={styles.jointToggleSub}>
                    Sustituye saltos y burpees por movimientos de bajo impacto articular.
                  </Text>
                </View>
                <Ionicons
                  name={kneeFriendly ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={kneeFriendly ? '#10B981' : Colors.text.muted}
                />
              </TouchableOpacity>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepBox}>
              <View style={styles.systemTagPill}>
                <View style={styles.systemDot} />
                <Text style={styles.systemTagText}>Paso 4 de 4 · Biometría</Text>
              </View>
              <Text style={styles.stepTitle}>Parámetros Físicos</Text>
              <Text style={styles.stepSubtitle}>Opcionales — permiten calcular hidratación y calorías diarias</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Edad (años)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. 24"
                  placeholderTextColor={Colors.text.muted}
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Peso actual (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. 72.5"
                  placeholderTextColor={Colors.text.muted}
                  value={weight}
                  onChangeText={setWeight}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Altura (cm)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ej. 175"
                  placeholderTextColor={Colors.text.muted}
                  value={height}
                  onChangeText={setHeight}
                  keyboardType="decimal-pad"
                />
              </View>

              <TouchableOpacity
                style={styles.skipBioBtn}
                onPress={() => handleFinish(true)}
                disabled={loading}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
              >
                <Text style={styles.skipBioText}>Omitir biometría y Despertar ahora ›</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <View style={[styles.nav, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          {step > 0 && (
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep((s) => s - 1)}>
              <Text style={styles.backText}>Atrás</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.nextBtn, loading && { opacity: 0.7 }]}
            onPress={handleNext}
            disabled={loading}
          >
            <Text style={styles.nextText}>
              {step < 3 ? 'Siguiente' : loading ? 'Guardando perfil...' : 'Completar perfil'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },
  flexContainer: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  progressBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 16,
    paddingBottom: Spacing.md,
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.bg.elevated,
  },
  progressDotActive: { backgroundColor: Colors.brand.primary, width: 28 },
  content: { padding: Spacing.base, paddingBottom: Spacing['3xl'] },
  stepBox: { gap: 4 },
  systemTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
  },
  systemDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.brand.primary,
  },
  systemTagText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  heroBadgeBox: {
    alignItems: 'center',
    marginVertical: 8,
  },
  avatarGlowWrapper: {
    borderRadius: Radius.full,
    padding: 4,
    borderWidth: 1.5,
    borderColor: Colors.borderAccent,
  },
  presetsContainer: {
    marginVertical: 10,
    gap: 8,
  },
  presetsLabel: {
    color: Colors.text.secondary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  presetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg.deepCard,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    minHeight: 44,
    paddingVertical: 8,
    borderWidth: 1,
  },
  presetEmoji: {
    fontSize: 16,
  },
  presetText: {
    color: Colors.text.light,
    fontSize: 12.5,
    fontFamily: Fonts.semibold,
  },
  stepTitle: {
    color: Colors.text.primary,
    fontSize: 24,
    fontFamily: Fonts.bold,
    marginBottom: Spacing.xs,
  },
  stepSubtitle: {
    color: Colors.text.secondary,
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: Spacing.md,
  },
  subSectionLabel: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontFamily: Fonts.semibold,
    marginTop: 16,
    marginBottom: 8,
  },
  nameInputContainer: {
    backgroundColor: Colors.bg.deepCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
    marginTop: 4,
  },
  nameTextInput: {
    backgroundColor: Colors.bg.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.text.primary,
    fontSize: 17,
    fontFamily: Fonts.bold,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  nameHint: {
    color: Colors.text.muted,
    fontSize: 11.5,
    lineHeight: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  optionCard: {
    width: '48%',
    minHeight: 88,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  optionSelected: {
    borderColor: Colors.brand.primary,
    backgroundColor: 'rgba(0, 229, 255, 0.14)',
  },
  optionEmoji: { fontSize: 26 },
  optionLabel: {
    color: Colors.text.secondary,
    fontSize: Fonts.sizes.sm,
    textAlign: 'center',
    fontFamily: Fonts.semibold,
  },
  optionLabelSelected: { color: Colors.text.primary, fontFamily: Fonts.bold },
  levelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    minHeight: 60,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  levelEmoji: { fontSize: 28 },
  levelLabel: {
    color: Colors.text.secondary,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.bold,
  },
  levelDesc: {
    color: Colors.text.muted,
    fontSize: Fonts.sizes.xs,
    marginTop: 2,
  },
  inputGroup: { marginBottom: Spacing.base },
  inputLabel: {
    color: Colors.text.secondary,
    fontSize: 12,
    marginBottom: Spacing.xs,
    fontFamily: Fonts.semibold,
  },
  input: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    color: Colors.text.primary,
    fontSize: Fonts.sizes.base,
    fontFamily: Fonts.medium,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  jointToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    padding: Spacing.base,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginTop: Spacing.md,
  },
  jointToggleCardActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#10B981',
  },
  jointToggleTitle: {
    color: Colors.text.primary,
    fontSize: 13,
    fontFamily: Fonts.bold,
  },
  jointToggleSub: {
    color: Colors.text.secondary,
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  skipBioBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingVertical: 12,
    marginTop: 6,
  },
  skipBioText: {
    color: Colors.brand.primary,
    fontSize: 13,
    fontFamily: Fonts.semibold,
  },
  nav: {
    flexDirection: 'row',
    padding: Spacing.base,
    paddingTop: 12,
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bg.deepCard,
  },
  backBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backText: { color: Colors.text.secondary, fontFamily: Fonts.semibold, fontSize: Fonts.sizes.sm },
  nextBtn: {
    flex: 2,
    minHeight: 48,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextText: { color: Colors.text.inverse, fontFamily: Fonts.bold, fontSize: Fonts.sizes.base },
});
