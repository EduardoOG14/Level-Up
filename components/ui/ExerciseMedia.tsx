import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts } from '../../constants/theme';

interface ExerciseMediaProps {
  gifUrl?: string;
  rawGifUrl?: string;
  thumbnailUrl?: string;
  style?: any;
  resizeMode?: 'contain' | 'cover';
}

export function ExerciseMedia({
  gifUrl,
  rawGifUrl,
  thumbnailUrl,
  style,
  resizeMode = 'contain',
}: ExerciseMediaProps) {
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // Priorizar el raw directo de GitHub para evitar bloqueos por cuota de 50MB en jsDelivr
  const initialUri = rawGifUrl || gifUrl;
  const [currentUri, setCurrentUri] = useState<string | undefined>(initialUri);

  // Sincronizar dinámicamente cuando cambian las props de URL (ej. al avanzar estaciones en el modal)
  useEffect(() => {
    const nextUri = rawGifUrl || gifUrl;
    setCurrentUri(nextUri);
    setHasError(false);
    setLoading(true);
  }, [rawGifUrl, gifUrl]);

  // Sanitizar el thumbnail para asegurar que use raw.githubusercontent.com y no falle con 403
  const safeThumbnailUrl = thumbnailUrl
    ? thumbnailUrl.replace(
        'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main',
        'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main'
      )
    : undefined;

  const handleError = () => {
    // Si falla uno, intentar la alternativa
    if (currentUri === rawGifUrl && gifUrl && gifUrl !== rawGifUrl) {
      setCurrentUri(gifUrl);
      setHasError(false);
      setLoading(true);
    } else if (currentUri === gifUrl && rawGifUrl && gifUrl !== rawGifUrl) {
      setCurrentUri(rawGifUrl);
      setHasError(false);
      setLoading(true);
    } else {
      setHasError(true);
      setLoading(false);
    }
  };

  if (!currentUri || hasError) {
    return (
      <View style={[styles.placeholderBox, style]}>
        <Ionicons name="fitness-outline" size={26} color={Colors.text.muted} />
        <Text style={styles.placeholderText}>Sin vista previa</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <ExpoImage
        source={{ uri: currentUri }}
        placeholder={safeThumbnailUrl ? { uri: safeThumbnailUrl } : undefined}
        style={StyleSheet.absoluteFill}
        contentFit={resizeMode}
        cachePolicy="disk"
        transition={250}
        onLoadStart={() => setLoading(true)}
        onLoad={() => setLoading(false)}
        onError={handleError}
      />
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={Colors.brand.primary} size="small" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bg.deepCard,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 7, 17, 0.4)',
  },
  placeholderBox: {
    backgroundColor: Colors.bg.deepCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  placeholderEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  placeholderText: {
    color: Colors.text.muted,
    fontSize: 12,
    fontFamily: Fonts.medium,
    marginTop: 4,
  },
});
