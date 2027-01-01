import { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { APP_NAME, cardSubtitle, cardTitle, STORE_URL } from '../domain/share';
import { Sky } from './Sky';
import { colors, fonts, space } from './theme';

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
  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <Text style={styles.title}>{cardTitle(stars, constellationName)}</Text>
      <Text style={styles.subtitle}>{cardSubtitle(stars)}</Text>
      <View style={styles.sky}>
        <Sky seed={seed} lit={stars} size={CARD_WIDTH - space.xl * 2} />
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
    borderRadius: 20,
    overflow: 'hidden',
  },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.starlight },
  subtitle: { fontSize: 14, lineHeight: 19, color: colors.mist, marginTop: space.xs },
  sky: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  brand: { fontFamily: fonts.display, fontSize: 15, color: colors.glow },
  store: { fontSize: 9, lineHeight: 12, color: colors.mist, marginTop: 2 },
});
