import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fonts } from '../../constants/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const bottomPadding = isIOS ? 28 : Math.max(insets.bottom, 10);
  const barHeight = isIOS ? 88 : (64 + Math.max(insets.bottom, 6));

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: '#07090F',
          borderTopColor: 'rgba(0, 229, 255, 0.22)',
          borderTopWidth: 1,
          height: barHeight,
          paddingBottom: bottomPadding,
          paddingTop: 8,
          elevation: 12,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.45,
          shadowRadius: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
          justifyContent: 'center',
          alignItems: 'center',
        },
        tabBarActiveTintColor: '#00E5FF',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: Fonts.bold,
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
      backBehavior="history"
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Sistema',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'flash' : 'flash-outline'}
              size={24}
              color={focused ? '#00E5FF' : '#94A3B8'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="workouts"
        options={{
          title: 'Mazmorras',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'barbell' : 'barbell-outline'}
              size={24}
              color={focused ? '#00E5FF' : '#94A3B8'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="tutor"
        options={{
          title: 'CORTEX',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'hardware-chip' : 'hardware-chip-outline'}
              size={24}
              color={focused ? '#00E5FF' : '#94A3B8'}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Cazador',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'shield' : 'shield-outline'}
              size={24}
              color={focused ? '#00E5FF' : '#94A3B8'}
            />
          ),
        }}
      />
    </Tabs>
  );
}
