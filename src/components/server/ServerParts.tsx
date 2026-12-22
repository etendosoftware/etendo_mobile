import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import locale from '../../i18n/locale';
import { Server, ServerType } from '../../servers/types';
import { serverLogoUrl } from '../../servers/connection';
import { displayServerUrl } from '../../servers/url';
import { C, isTestLike, typeStyle } from './theme';
import { AlertIcon, BackIcon } from './icons';

const etendoLogo = require('../../../assets/etendo-logotype.png');

// First letter of the user name, for the avatar.
export const userInitial = (username?: string | null) =>
  (username || '?').trim().charAt(0).toUpperCase() || '?';

// PRO / TEST / DEV / DEMO pill.
export const ServerTag = ({
  type,
  onDark = false,
}: {
  type?: ServerType | null;
  onDark?: boolean;
}) => {
  const st = typeStyle(type);
  return (
    <View
      style={[styles.tag, { backgroundColor: onDark ? st.barBg : st.bg }]}
      testID="server-tag"
    >
      <Text style={[styles.tagText, { color: onDark ? st.barColor : st.color }]}>
        {locale.t(st.tagKey)}
      </Text>
    </View>
  );
};

// Orange warning shown while working on a TEST server.
export const TestBanner = ({ type, style }: { type?: ServerType | null; style?: ViewStyle }) => {
  if (!isTestLike(type)) {
    return null;
  }
  return (
    <View style={[styles.testBanner, style]} accessibilityRole="alert" testID="test-banner">
      <AlertIcon color={C.testText} />
      <Text style={styles.testBannerText}>{locale.t('Server:TestWarning')}</Text>
    </View>
  );
};

// Company logo the server already serves for its login; Etendo logo when the
// server has none or it cannot be loaded.
export const ServerLogo = ({
  server,
  width = 200,
  height = 64,
  style,
}: {
  server?: Server | null;
  width?: number;
  height?: number;
  style?: any;
}) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [server?.url]);
  const logoUrl = server && server.type !== 'demo' && !failed ? serverLogoUrl(server.url) : null;
  const useServerLogo = logoUrl !== null;
  return (
    <Image
      testID="server-logo"
      accessibilityLabel={locale.t('Server:Logo')}
      source={logoUrl ? { uri: logoUrl } : etendoLogo}
      onError={() => setFailed(true)}
      resizeMode="contain"
      style={[{ width: useServerLogo ? width : height, height }, style]}
    />
  );
};

// Name + tag + URL, used in lists and cards.
export const ServerSummary = ({ server, showUrl = true }: { server: Server; showUrl?: boolean }) => (
  <View style={styles.summary}>
    <View style={styles.summaryTitle}>
      <Text style={styles.summaryName} numberOfLines={1} ellipsizeMode="tail">
        {server.name}
      </Text>
      <ServerTag type={server.type} />
    </View>
    {showUrl ? <Text style={styles.summaryUrl}>{displayServerUrl(server.url)}</Text> : null}
  </View>
);

// "Back" pill button used by the full-screen pages.
export const BackButton = ({ onPress, label }: { onPress: () => void; label?: string }) => (
  <TouchableOpacity
    onPress={onPress}
    style={styles.back}
    accessibilityRole="button"
    testID="back-button"
  >
    <BackIcon size={18} />
    <Text style={styles.backText}>{label || locale.t('Back')}</Text>
  </TouchableOpacity>
);

// Round radio indicator.
export const Radio = ({ selected }: { selected: boolean }) => (
  <View
    style={[
      styles.radio,
      selected ? { borderWidth: 6, borderColor: C.navy } : { borderWidth: 2, borderColor: C.radioOff },
    ]}
  />
);

const styles = StyleSheet.create({
  tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'center' },
  tagText: { fontSize: 11, fontWeight: '700' },
  testBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.testBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  testBannerText: { color: C.testText, fontSize: 14, flex: 1 },
  summary: { flex: 1, minWidth: 0 },
  summaryTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryName: { fontSize: 15, fontWeight: '700', color: C.text, flexShrink: 1 },
  summaryUrl: { fontSize: 13, color: C.textMuted, marginTop: 2 },
  back: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 10,
    backgroundColor: C.lavender,
  },
  backText: { color: C.navy, fontSize: 14, fontWeight: '700' },
  radio: { width: 20, height: 20, borderRadius: 10 },
});
