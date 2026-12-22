import React, { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import locale from '../../i18n/locale';
import { Server } from '../../servers/types';
import { C } from '../../components/server/theme';
import { AppIcon, ChevronRightIcon, ServerIcon } from '../../components/server/icons';
import { ServerTag } from '../../components/server/ServerParts';

export interface HomeApp {
  name: string;
  screenName: string;
  description?: string;
}

// Short server name for the bar: "Empresa · Producción" -> "Empresa".
export const shortServerName = (server?: Server | null) =>
  server ? server.name.split(' · ')[0] : '';

export { userInitial } from '../../components/server/ServerParts';
import { userInitial } from '../../components/server/ServerParts';

// Navy bar of the home: current server on the left, user menu on the right.
export const HomeTopBar = ({
  server,
  username,
  profileImage,
  onProfile,
  onSettings,
  onLogout,
}: {
  server?: Server | null;
  username?: string | null;
  profileImage?: string | null;
  onProfile: () => void;
  onSettings: () => void;
  onLogout: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const pick = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  return (
    <View style={styles.bar} testID="home-top-bar">
      <View style={styles.barServer}>
        <ServerIcon color={C.white} />
        <Text style={styles.barName} numberOfLines={1} ellipsizeMode="tail">
          {shortServerName(server)}
        </Text>
        {server ? <ServerTag type={server.type} onDark /> : null}
      </View>
      <TouchableOpacity
        style={styles.avatar}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={locale.t('Home:UserMenu')}
        accessibilityState={{ expanded: open }}
        testID="user-menu-button"
      >
        {profileImage ? (
          <Image source={{ uri: `data:image/jpeg;base64,${profileImage}` }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarText}>{userInitial(username)}</Text>
        )}
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} testID="user-menu-overlay" />
        <View style={[styles.menu, { top: insets.top + 64 }]} testID="user-menu">
          <MenuItem text={locale.t('Profile')} onPress={pick(onProfile)} testID="menu-profile" />
          <MenuItem text={locale.t('Settings')} onPress={pick(onSettings)} testID="menu-settings" divider />
          <MenuItem text={locale.t('Log out')} onPress={pick(onLogout)} testID="menu-logout" divider />
        </View>
      </Modal>
    </View>
  );
};

const MenuItem = ({ text, onPress, divider, testID }: any) => (
  <TouchableOpacity
    style={[styles.menuItem, divider ? styles.menuDivider : null]}
    onPress={onPress}
    accessibilityRole="menuitem"
    testID={testID}
  >
    <Text style={styles.menuText}>{text}</Text>
  </TouchableOpacity>
);

// Up to 3 apps: cards with description. 4 or more: 2-column grid, all visible.
export const AppList = ({ apps, onOpen }: { apps: HomeApp[]; onOpen: (app: HomeApp) => void }) => {
  if (apps.length <= 3) {
    return (
      <View testID="apps-list">
        {apps.map(app => (
          <TouchableOpacity
            key={app.screenName}
            style={styles.card}
            onPress={() => onOpen(app)}
            accessibilityRole="button"
            accessibilityLabel={locale.t('Home:OpenApp', { name: app.name })}
            testID={`app-${app.screenName}`}
          >
            <View style={styles.appIcon}>
              <AppIcon />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardName} numberOfLines={2}>
                {app.name}
              </Text>
              {app.description ? (
                <Text style={styles.cardDesc} numberOfLines={2}>
                  {app.description}
                </Text>
              ) : null}
            </View>
            <ChevronRightIcon />
          </TouchableOpacity>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.grid} testID="apps-grid">
      {apps.map(app => (
        <TouchableOpacity
          key={app.screenName}
          style={styles.tile}
          onPress={() => onOpen(app)}
          accessibilityRole="button"
          accessibilityLabel={locale.t('Home:OpenApp', { name: app.name })}
          testID={`app-${app.screenName}`}
        >
          <View style={styles.appIcon}>
            <AppIcon />
          </View>
          <Text style={styles.tileName} numberOfLines={3}>
            {app.name}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

// The user has no sub-app: tell them instead of showing an empty home.
export const NoApps = () => (
  <View style={styles.empty} testID="no-apps">
    <Text style={styles.emptyTitle}>{locale.t('Home:NoApps')}</Text>
    <Text style={styles.emptyText}>{locale.t('Home:NoAppsHelp')}</Text>
  </View>
);

const shadow = {
  shadowColor: C.navy,
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

const styles = StyleSheet.create({
  bar: {
    backgroundColor: C.navy,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  barServer: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  barName: { color: C.white, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: { width: 44, height: 44 },
  avatarText: { color: C.navy, fontSize: 17, fontWeight: '700' },
  menu: {
    position: 'absolute',
    right: 14,
    width: 210,
    backgroundColor: C.white,
    borderRadius: 12,
    padding: 6,
    ...shadow,
    shadowOpacity: 0.2,
    elevation: 8,
  },
  menuItem: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 12 },
  menuDivider: { borderTopWidth: 1, borderTopColor: '#eeeeee' },
  menuText: { fontSize: 15, color: C.navy },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#e0e0e4',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginBottom: 10,
    ...shadow,
  },
  appIcon: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: C.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1, minWidth: 0 },
  cardName: { fontSize: 17, fontWeight: '700', color: C.text },
  cardDesc: { fontSize: 14, color: C.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: {
    width: '48.5%',
    minHeight: 118,
    gap: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: '#e0e0e4',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    ...shadow,
  },
  tileName: { fontSize: 16, fontWeight: '700', color: C.text },
  empty: {
    backgroundColor: C.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: C.text },
  emptyText: { fontSize: 14, color: C.textMuted, marginTop: 4 },
});

/**
 * Size of the bottom illustration: as wide as the screen allows (80% on
 * phones, the full width on tablets) and as tall as its own proportions say,
 * so it sits on the bottom edge instead of floating in an oversized box.
 * It never takes more than 40% of the screen height.
 */
export const illustrationSize = (
  source: any,
  screenWidth: number,
  screenHeight: number,
): { width: number; height: number } => {
  const asset = Image.resolveAssetSource?.(source);
  const ratio = asset?.width && asset?.height ? asset.height / asset.width : 1;
  let width = screenWidth * (ratio < 1 ? 1 : 0.8);
  let height = width * ratio;
  const maxHeight = screenHeight * 0.4;
  if (height > maxHeight) {
    height = maxHeight;
    width = height / ratio;
  }
  return { width, height };
};
