import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore, createUserProfile } from '../../stores/userStore';
import { PRESET_AVATARS, renderAvatarContent } from '../../components/ui/Avatar';
import { Colors, Fonts, Spacing, Radius } from '../../constants/theme';
import { SafeScreen } from '../../components/ui/SafeScreen';

const GOALS = [
  { id: 'lose_weight', label: 'Perder peso', emoji: '⚖️' },
  { id: 'build_muscle', label: 'Ganar músculo', emoji: '💪' },
  { id: 'improve_endurance', label: 'Resistencia', emoji: '🏃' },
  { id: 'stay_active', label: 'Estilo activo', emoji: '⚡' },
  { id: 'flexibility', label: 'Flexibilidad', emoji: '🧘' },
  { id: 'mental_health', label: 'Foco mental', emoji: '🧠' },
];

const FITNESS_LEVELS = [
  { id: 'beginner', label: 'Principiante', desc: 'Menos de 3 meses', emoji: '🌱' },
  { id: 'intermediate', label: 'Intermedio', desc: '3 meses a 2 años', emoji: '🌿' },
  { id: 'advanced', label: 'Avanzado', desc: 'Más de 2 años', emoji: '🌳' },
];

const EQUIPMENT_OPTIONS = [
  { id: 'none', label: 'Sin equipo (Corporal)', emoji: '🏠' },
  { id: 'dumbbells', label: 'Mancuernas', emoji: '🏋️' },
  { id: 'resistance_band', label: 'Bandas elásticas', emoji: '🔗' },
  { id: 'gym', label: 'Gimnasio completo', emoji: '🏟️' },
  { id: 'barbell', label: 'Barra y discos', emoji: '🏋️‍♂️' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { user, updateProfile } = useUserStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState<string>(user?.avatar || 'preset:shadow_knight');
  const [goals, setGoals] = useState<string[]>(user?.goals || []);
  const [fitnessLevel, setFitnessLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [equipment, setEquipment] = useState<string[]>(['none']);
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [kneeFriendly, setKneeFriendly] = useState(false);
  const [loading, setLoading] = useState(false);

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
        Alert.alert('Nombre Requerido ⚡', 'Ingresa un nombre para despertar a tu Cazador en el Sistema.');
        return;
      }
    } else if (step === 1) {
      if (goals.length === 0) {
        Alert.alert('Objetivo Requerido', 'Selecciona al menos un objetivo para calibrar tus rutinas.');
        return;
      }
    } else if (step === 2) {
      if (equipment.length === 0) {
        Alert.alert('Equipamiento Requerido', 'Selecciona al menos una opción de equipamiento.');
        return;
      }
    }

    if (step < 3) {
      setStep((s) => s + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async (skipBiometrics = false) => {
    setLoading(true);
    try {
      const finalGoals = goals.length > 0 ? goals : ['stay_active'];
      const finalEq = equipment.length > 0 ? equipment : ['none'];
      const profileData: any = {
        name: name.trim() || 'Cazador',
        avatar: avatar || 'preset:shadow_knight',
        goals: finalGoals,
        fitnessLevel,
        equipment: finalEq,
        updatedAt: new Date().toISOString(),
      };
      if (!skipBiometrics) {
        if (age) profileData.age = parseInt(age, 10);
        if (weight) profileData.weight = parseFloat(weight);
        if (height) profileData.height = parseFloat(height);
      }

      const parsedW = profileData.weight || 70;
      const parsedH = (profileData.height || 175) / 100;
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
      Alert.alert('Error', 'No se pudo guardar tu perfil. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen style={styles.container}>
      <View style={styles.progressBar}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.progressDot, i <= step && styles.progressDotActive]} />
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* PASO 0: IDENTIDAD DEL CAZADOR (AVATAR PRESET + NOMBRE) */}
        {step === 0 && (
          <View style={styles.stepBox}>
            <View style={styles.systemTagPill}>
              <View style={styles.systemDot} />
              <Text style={styles.systemTagText}>PASO 1 DE 4 • DESPERTAR</Text>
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
                      <Text style={styles.presetEmoji}>{p.emoji}</Text>
                      <Text
                        style={[
                          styles.presetText,
                          isSelected && { color: p.color, fontFamily: Fonts.bold },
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
              <Text style={styles.inputLabel}>NOMBRE DE CAZADOR *</Text>
              <TextInput
                style={styles.nameTextInput}
                placeholder="Ej. Sung Jin-Woo, Shadow, Alex..."
                placeholderTextColor={Colors.text.muted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                maxLength={25}
                returnKeyType="done"
              />
              <Text style={styles.nameHint}>
                100% local en tu dispositivo. Puedes subir foto real luego desde Cazador.
              </Text>
            </View>
          </View>
        )}

        {/* PASO 1: OBJETIVO PRINCIPAL & NIVEL */}
        {step === 1 && (
          <View style={styles.stepBox}>
            <View style={styles.systemTagPill}>
              <View style={styles.systemDot} />
              <Text style={styles.systemTagText}>PASO 2 DE 4 • CALIBRACIÓN</Text>
            </View>
            <Text style={styles.stepTitle}>Objetivo y Nivel</Text>
            <Text style={styles.stepSubtitle}>
              Selecciona tus metas e intensidad inicial
            </Text>

            <View style={styles.grid}>
              {GOALS.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.optionCard, goals.includes(g.id) && styles.optionSelected]}
                  onPress={() => toggleGoal(g.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.optionEmoji}>{g.emoji}</Text>
                  <Text style={[styles.optionLabel, goals.includes(g.id) && styles.optionLabelSelected]}>
                    {g.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.subSectionLabel}>NIVEL DE EXPERIENCIA</Text>
            {FITNESS_LEVELS.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={[styles.levelCard, fitnessLevel === l.id && styles.optionSelected]}
                onPress={() => setFitnessLevel(l.id as any)}
                activeOpacity={0.75}
              >
                <Text style={styles.levelEmoji}>{l.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.levelLabel, fitnessLevel === l.id && styles.optionLabelSelected]}>
                    {l.label}
                  </Text>
                  <Text style={styles.levelDesc}>{l.desc}</Text>
                </View>
                <Ionicons
                  name={fitnessLevel === l.id ? 'checkmark-circle' : 'ellipse-outline'}
                  size={20}
                  color={fitnessLevel === l.id ? Colors.brand.primary : Colors.text.muted}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* PASO 2: EQUIPO DISPONIBLE & CUIDADO ARTICULAR */}
        {step === 2 && (
          <View style={styles.stepBox}>
            <View style={styles.systemTagPill}>
              <View style={styles.systemDot} />
              <Text style={styles.systemTagText}>PASO 3 DE 4 • ARSENAL</Text>
            </View>
            <Text style={styles.stepTitle}>Tu Equipamiento</Text>
            <Text style={styles.stepSubtitle}>CORTEX adaptará todos los ejercicios a lo que tienes disponible</Text>
            <View style={styles.grid}>
              {EQUIPMENT_OPTIONS.map((e) => (
                <TouchableOpacity
                  key={e.id}
                  style={[styles.optionCard, equipment.includes(e.id) && styles.optionSelected]}
                  onPress={() => toggleEquipment(e.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.optionEmoji}>{e.emoji}</Text>
                  <Text style={[styles.optionLabel, equipment.includes(e.id) && styles.optionLabelSelected]}>
                    {e.label}
                  </Text>
                </TouchableOpacity>
              ))}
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

        {/* PASO 3: BIOMETRÍA OPCIONAL */}
        {step === 3 && (
          <View style={styles.stepBox}>
            <View style={styles.systemTagPill}>
              <View style={styles.systemDot} />
              <Text style={styles.systemTagText}>PASO 4 DE 4 • BIOMETRÍA</Text>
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
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={styles.skipBioBtn}
              onPress={() => handleFinish(true)}
              disabled={loading}
              activeOpacity={0.75}
            >
              <Text style={styles.skipBioText}>Omitir biometría y Despertar ahora ›</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <View style={styles.nav}>
        {step > 0 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep((s) => s - 1)}>
            <Text style={styles.backText}>← Atrás</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextBtn, loading && { opacity: 0.7 }]}
          onPress={handleNext}
          disabled={loading}
        >
          <Text style={styles.nextText}>
            {step < 3 ? 'Siguiente →' : loading ? 'Despertando...' : '¡Despertar Cazador! ⚡'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },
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
    paddingVertical: 4,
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
    fontSize: 10,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
  },
  heroBadgeBox: {
    alignItems: 'center',
    marginVertical: 8,
  },
  avatarGlowWrapper: {
    borderRadius: 50,
    padding: 4,
    borderWidth: 2,
    borderColor: Colors.brand.primary,
    shadowColor: Colors.brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  presetsContainer: {
    marginVertical: 10,
    gap: 8,
  },
  presetsLabel: {
    color: Colors.text.secondary,
    fontSize: 11.5,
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
    paddingVertical: 8,
    borderWidth: 1,
  },
  presetEmoji: {
    fontSize: 16,
  },
  presetText: {
    color: Colors.text.light,
    fontSize: 12,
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
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.7,
    marginTop: 14,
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
    color: '#FFFFFF',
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
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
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
    fontSize: 11,
    marginBottom: Spacing.xs,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    color: Colors.text.primary,
    fontSize: Fonts.sizes.base,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  jointToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  skipBioBtn: {
    alignItems: 'center',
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
    paddingBottom: 28,
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bg.deepCard,
  },
  backBtn: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: Radius.full,
    paddingVertical: Spacing.base,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backText: { color: Colors.text.secondary, fontFamily: Fonts.semibold },
  nextBtn: {
    flex: 2,
    backgroundColor: Colors.brand.primary,
    borderRadius: Radius.full,
    paddingVertical: Spacing.base,
    alignItems: 'center',
  },
  nextText: { color: Colors.text.inverse, fontFamily: Fonts.bold, fontSize: Fonts.sizes.base },
});
