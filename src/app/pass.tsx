import Feather from '@expo/vector-icons/Feather';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { READY_UNLOCKS } from '../config/monetization';
import { buyPass, loadPassProduct, purchasesAvailable, restorePass } from '../services/purchases';
import { useStarglow } from '../store/useStarglow';
import { PrimaryButton } from '../ui/controls';
import { useStoreEnabled } from '../ui/useStoreEnabled';
import { passSource } from '../domain/analytics';
import { colors, radius, space, TOUCH, type } from '../ui/theme';
import { usePurchaseEvents } from '../ui/usePassSync';
import { getOfferPlacement, setOfferPlacement, track } from '../services/analytics';

type Notice = { tone: 'info' | 'error'; text: string } | null;

export default function PassScreen() {
  const passOwned = useStarglow((s) => s.passOwned);
  const setPassOwned = useStarglow((s) => s.setPassOwned);
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const storeOn = useStoreEnabled();
  const [notice, setNotice] = useState<Notice>(null);
  const unavailable: Notice = !purchasesAvailable
    ? { tone: 'info', text: 'Purchases work in the Play Store version of Starglow.' }
    : !storeOn
      ? { tone: 'info', text: 'Purchases are paused for now. A Pass you own stays yours.' }
      : null;

  const { source } = useLocalSearchParams<{ source?: string }>();
  useEffect(() => {
    const placement = passSource(source);
    setOfferPlacement(placement);
    track('offer_view', { placement });
  }, [source]);

  useEffect(() => {
    if (!storeOn || passOwned) return;
    loadPassProduct()
      .then((product) => setPrice(product?.price ?? null))
      .catch(() => setPrice(null));
  }, [passOwned, storeOn]);

  useEffect(
    () =>
      usePurchaseEvents.subscribe(({ last }) => {
        if (!last) return;
        setBusy(false);
        if (last.kind === 'pending')
          setNotice({ tone: 'info', text: 'Payment pending. The Pass unlocks once it clears.' });
        if (last.kind === 'error')
          setNotice({ tone: 'error', text: "The purchase didn't go through. You weren't charged." });
        if (last.kind === 'cancelled') setNotice(null);
      }),
    [],
  );

  const onBuy = async () => {
    setNotice(null);
    setBusy(true);
    try {
      track('purchase_start', { placement: getOfferPlacement() });
      await buyPass();
    } catch {
      track('purchase_fail', { placement: getOfferPlacement(), reason: 'store_unreachable' });
      setBusy(false);
      setNotice({ tone: 'error', text: "Couldn't reach the store. Check your connection and try again." });
    }
  };

  const onRestore = async () => {
    setNotice(null);
    setBusy(true);
    try {
      const owned = await restorePass();
      if (owned === null) throw new Error('unavailable');
      track('restore_success', { placement: getOfferPlacement(), owned });
      if (owned) setPassOwned(true);
      else setNotice({ tone: 'info', text: 'No Starglow Pass found for this store account.' });
    } catch {
      setNotice({ tone: 'error', text: "Couldn't reach the store. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.close}
          hitSlop={8}
        >
          <Feather name="x" size={24} color={colors.starlight} />
        </Pressable>

        <Text style={type.title} accessibilityRole="header">
          Starglow Pass
        </Text>
        <Text style={[type.body, styles.muted]}>
          One purchase, yours for good. Daily check-ins and your stars are always free.
        </Text>

        <View style={styles.list}>
          {READY_UNLOCKS.map((unlock) => (
            <View key={unlock.title} style={styles.item}>
              <Feather name={unlock.icon} size={22} color={colors.glow} />
              <View style={styles.itemText}>
                <Text style={type.heading}>{unlock.title}</Text>
                <Text style={type.small}>{unlock.body}</Text>
              </View>
            </View>
          ))}
        </View>

        {passOwned ? (
          <View style={styles.owned} accessibilityLiveRegion="polite">
            <Feather name="check-circle" size={20} color={colors.glow} />
            <Text style={[type.body, styles.ownedText]}>You have the Starglow Pass. Thank you!</Text>
          </View>
        ) : (
          <>
            <PrimaryButton
              label={busy ? 'Working…' : price ? `Get the Pass · ${price}` : 'Get the Pass'}
              disabled={busy || !storeOn}
              onPress={onBuy}
            />
            <Text style={[type.small, styles.subline]}>One-time purchase. No subscription. No account.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={onRestore}
              disabled={busy || !storeOn}
              style={styles.restore}
            >
              <Text style={[type.body, styles.restoreText]}>Restore purchase</Text>
            </Pressable>
          </>
        )}

        {(notice ?? unavailable) ? (
          <Text
            style={[type.small, { color: (notice ?? unavailable)?.tone === 'error' ? colors.danger : colors.mist }]}
            accessibilityLiveRegion="polite"
          >
            {(notice ?? unavailable)?.text}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  content: { padding: space.xl, gap: space.lg },
  close: { width: TOUCH, height: TOUCH, justifyContent: 'center', marginLeft: -space.sm },
  muted: { color: colors.mist },
  list: { gap: space.lg, marginVertical: space.md },
  item: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  itemText: { flex: 1, gap: space.xs },
  owned: {
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glow,
  },
  ownedText: { color: colors.starlight, flex: 1 },
  restore: { minHeight: TOUCH, alignItems: 'center', justifyContent: 'center' },
  subline: { color: colors.mist, textAlign: 'center' },
  restoreText: { color: colors.mist, textDecorationLine: 'underline' },
});
