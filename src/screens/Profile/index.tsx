//Imports
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import locale from '../../i18n/locale';
import { ShowProfilePicture } from '../../components';
import { version } from '../../../package.json';
import {
  selectBindaryImg,
  selectData,
  selectSelectedServer,
  selectSelectedUrl,
  selectToken,
} from '../../../redux/user';
import { useAppSelector } from '../../../redux';
import { isAccessDeniedError, useEtrest } from '../../../hook/useEtrest';
import { useUser } from '../../../hook/useUser';
import { C } from '../../components/server/theme';
import { ChevronRightIcon } from '../../components/server/icons';
import {
  BackButton,
  ServerLogo,
  ServerSummary,
  userInitial,
} from '../../components/server/ServerParts';
import { ActionButton } from '../../components/server/FormParts';

import { show } from 'etendo-ui-library/dist-native/components/alert/AlertManager';

const Profile = props => {
  //States
  const [role, setRole] = useState<string>('');
  const [org, setOrg] = useState<string>('');
  const [client, setClient] = useState<string>('');
  const [warehouse, setWarehouse] = useState<string>('');
  const data = useAppSelector(selectData);
  const token = useAppSelector(selectToken);
  const bindaryImg = useAppSelector(selectBindaryImg);
  const selectedUrl = useAppSelector(selectSelectedUrl);
  const server = useAppSelector(selectSelectedServer);

  const {
    getOrganizationName,
    getRoleName,
    getWarehouseName,
    getClientName,
  } = useEtrest(selectedUrl, token);
  const { logout } = useUser();

  useEffect(() => {
    if (data) {
      // Each field is resolved independently: if the role cannot read one of
      // these entities, only that field falls back to '*'.
      let accessDenied = false;
      const orNull = (promise: Promise<string>) =>
        promise.catch(error => {
          accessDenied = accessDenied || isAccessDeniedError(error);
          return null;
        });
      Promise.all([
        orNull(getOrganizationName(data)),
        orNull(getRoleName(data)),
        orNull(getWarehouseName(data)),
        orNull(getClientName(data)),
      ]).then(values => {
        const [org, role, warehouse, client] = values;
        setOrg(org);
        setRole(role);
        setWarehouse(warehouse);
        setClient(client);
        if (accessDenied) {
          // The role cannot read its own profile data: tell the user why and
          // end the session so the role can be fixed on the server.
          show(locale.t('RoleWithoutAccess'), 'error');
          logout();
        }
      });
    }
  }, [data]);

  const show_ = (value: string | null) => (value === null || value === ' ' ? '*' : value);

  const rows: [string, string][] = [
    ['Profile:Role', role],
    ['Profile:Org', org],
    ['Profile:Client', client],
    ['Profile:warehouse', warehouse],
  ];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {locale.t('Profile')}
        </Text>
        <BackButton onPress={() => props.navigation.goBack()} />
      </View>

      <View style={styles.user}>
        <View style={styles.avatar}>
          {bindaryImg ? (
            <ShowProfilePicture bindaryData={bindaryImg} username={data?.username} />
          ) : (
            <Text style={styles.avatarText}>{userInitial(data?.username)}</Text>
          )}
        </View>
        <View style={styles.flex}>
          <Text style={styles.userName} numberOfLines={1}>
            {data?.username}
          </Text>
          <Text style={styles.muted}>
            {locale.t('Profile:Username', { name: data?.username || '' })}
          </Text>
        </View>
      </View>

      <Text style={styles.label}>{locale.t('Profile:WhereYouWork')}</Text>
      <View style={styles.box}>
        {server ? (
          <TouchableOpacity
            style={[styles.serverRow, styles.rowDivider]}
            onPress={() => logout({ changeServer: true })}
            accessibilityRole="button"
            accessibilityLabel={`${locale.t('Server:Change')}: ${server.name}`}
            testID="profile-server"
          >
            <ServerLogo server={server} width={64} height={40} />
            <View style={styles.flex}>
              <Text style={styles.rowLabel}>{locale.t('Server:Server')}</Text>
              <ServerSummary server={server} />
            </View>
            <ChevronRightIcon />
          </TouchableOpacity>
        ) : null}
        {rows.map(([key, value], index) => (
          <View
            key={key}
            style={[styles.row, index < rows.length - 1 ? styles.rowDivider : null]}
          >
            <Text style={styles.rowLabel}>{locale.t(key)}</Text>
            <Text style={styles.rowValue} numberOfLines={3}>
              {show_(value)}
            </Text>
          </View>
        ))}
      </View>

      <ActionButton
        text={locale.t('Log out')}
        variant="outline"
        onPress={() => logout()}
        style={styles.logout}
        testID="profile-logout"
      />
      <Text style={styles.footer}>{locale.t('AppFooter', { version })}</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.white },
  content: { flexGrow: 1, padding: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  flex: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 26, fontWeight: '500', color: C.text },
  user: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 22, marginBottom: 8 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: { fontSize: 26, fontWeight: '700', color: C.navy },
  userName: { fontSize: 20, fontWeight: '700', color: C.text },
  muted: { fontSize: 14, color: C.textMuted },
  label: { fontSize: 13, color: C.textSoft, marginTop: 16, marginBottom: 6 },
  box: { borderWidth: 1, borderColor: C.border, borderRadius: 12, overflow: 'hidden' },
  serverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: C.selectedBg,
  },
  row: { paddingHorizontal: 12, paddingVertical: 10 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: C.border },
  rowLabel: { fontSize: 12, color: C.textMuted },
  rowValue: { fontSize: 15, fontWeight: '700', color: C.text },
  logout: { marginTop: 24 },
  footer: { marginTop: 'auto', paddingTop: 12, textAlign: 'center', fontSize: 12, color: C.label },
});

export default Profile;
