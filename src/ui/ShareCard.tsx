import { ComponentRef, Ref, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { APP_NAME, cardSubtitle, cardTitle, STORE_URL } from '../domain/share';
import { Sky } from './Sky';
import { colors, fonts, radius, space } from './theme';
import { useSkyTheme } from './useSkyTheme';

export const CARD_WIDTH = 320;
export const CARD_HEIGHT = 400; // 4:5, the share-friendly portrait ratio

export type CardRef = ComponentRef<typeof View>;

/** The image people share: their sky, the milestone, and where to get the app. */
export function ShareCard({
  seed,
  stars,
  constellationName,
  ref,
}: {
  seed: string;
  stars: number;
  constellationName?: string;
  ref?: Ref<CardRef>;
}) {
  // The sky gets whatever height the text leaves, so draw it at the box's real size.
  const [skySize, setSkySize] = useState(0);
  const skyTheme = useSkyTheme();
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <Text style={styles.title} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>
        {cardTitle(stars, constellationName)}
      </Text>
      <Text style={styles.subtitle} numberOfLines={2}>
        {cardSubtitle(stars)}
      </Text>
      <View
        style={styles.sky}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSkySize(Math.floor(Math.min(width, height)));
        }}
      >
        {skySize > 0 ? <Sky seed={seed} lit={stars} size={skySize} theme={skyTheme} /> : null}
      </View>
      <Text style={styles.brand}>{APP_NAME}: 75 Day Challenge</Text>
      <Text style={styles.store}>{STORE_URL.replace('https://', '')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    padding: space.xl,
    backgroundColor: colors.night,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.starlight },
  subtitle: { fontSize: 14, lineHeight: 19, color: colors.mist, marginTop: space.xs },
  sky: { flex: 1, minHeight: 0, marginVertical: space.sm, alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: fonts.display, fontSize: 15, color: colors.glow },
  store: { fontSize: 11, lineHeight: 14, color: colors.mist, marginTop: 2 },
});
