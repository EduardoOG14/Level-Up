import { useEffect } from 'react';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Platform, BackHandler, ToastAndroid, AppState, Keyboard } from 'react-native';
import { NavigationBar } from 'expo-navigation-bar';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import {
  useFonts,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { useUserStore } from '../stores/userStore';
import { usePlanStore } from '../stores/planStore';
import { useShadowArmyStore } from '../stores/shadowArmyStore';
import { useUpdateStore } from '../stores/updateStore';
import { UpdateModal } from '../components/system/UpdateModal';
import { SystemToast } from '../components/ui/SystemToast';
import { Colors } from '../constants/theme';
import { setupNotificationChannels } from '../services/notifications';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  const { loadLocalUser } = useUserStore();
  const { checkUpdate } = useUpdateStore();
  const pathname = usePathname();
  const router = useRouter();

  // Inicializar canales de notificación prioritarios en Android
  useEffect(() => {
    setupNotificationChannels();
  }, []);

  // Modo inmersivo para barra de navegación inferior de Android (oculta botones/barra de gestos)
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const hideSystemNavigationBar = () => {
      try {
        NavigationBar.setStyle('light');
        NavigationBar.setHidden(true);
      } catch (e) {
        console.warn('Error configurando barra de sistema:', e);
      }
    };

    hideSystemNavigationBar();

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        hideSystemNavigationBar();
      }
    });

    const keyboardHideSub = Keyboard.addListener('keyboardDidHide', () => {
      hideSystemNavigationBar();
    });

    return () => {
      appStateSub.remove();
      keyboardHideSub.remove();
    };
  }, []);

  // Reaplicar ocultación al navegar entre pantallas o cerrar modales
  useEffect(() => {
    if (Platform.OS === 'android') {
      try {
        NavigationBar.setHidden(true);
      } catch {
        // Ignorar errores transitorios de ventana
      }
    }
  }, [pathname]);

  // Control del botón Atrás de Android: respeta historial de pestañas y onboarding local
  useEffect(() => {
    let lastBackPress = 0;

    const handleHardwareBack = () => {
      if (pathname === '/onboarding') {
        return false; // onboarding.tsx maneja el retroceso por pasos
      }

      if (router.canGoBack()) {
        router.back();
        return true;
      }

      // Solo confirmar salida con doble toque en la raíz principal
      if (pathname === '/' || pathname === '/(tabs)' || pathname === '/(tabs)/index') {
        const now = Date.now();
        if (now - lastBackPress < 2000) {
          BackHandler.exitApp();
          return false;
        }
        lastBackPress = now;
        if (Platform.OS === 'android') {
          ToastAndroid.show('Presiona atrás de nuevo para salir de Level Up', ToastAndroid.SHORT);
        }
        return true;
      }

      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => subscription.remove();
  }, [pathname, router]);

  // Hidratar usuario, PlanStore y Ejército de Sombras al arranque antes de evaluar directivas
  useEffect(() => {
    (async () => {
      const [loadedUser] = await Promise.all([
        loadLocalUser(),
        usePlanStore.getState().initialize(),
      ]);
      if (loadedUser?.uid) {
        useShadowArmyStore.getState().initialize(loadedUser.uid);
      }
    })();
  }, []);

  // Verificación automática de actualizaciones al abrir la app
  useEffect(() => {
    const timer = setTimeout(() => {
      checkUpdate(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.bg.primary }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar style="light" />
        <NavigationBar hidden={true} style="light" />
        <Stack screenOptions={{ headerShown: false }} />
        <SystemToast />
        <UpdateModal />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
