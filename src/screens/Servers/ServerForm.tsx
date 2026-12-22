import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import locale from '../../i18n/locale';
import { useServers } from '../../../hook/useServers';
import { ADDRESS_ERROR_KEYS, useConnectServer } from '../../../hook/useConnectServer';
import { SELECTABLE_SERVER_TYPES, ServerType } from '../../servers/types';
import { displayServerUrl } from '../../servers/url';
import { C, typeStyle } from '../../components/server/theme';
import { AlertIcon, TrashIcon } from '../../components/server/icons';
import { BackButton } from '../../components/server/ServerParts';
import { ActionButton, AddressField, Field, fieldStyles } from '../../components/server/FormParts';

// Add a server (only its address) or edit a saved one (name, type, address, delete).
const ServerForm = ({ navigation, route }: any) => {
  const serverId: string | undefined = route?.params?.serverId;
  const { servers, update, remove, checkNewAddress } = useServers();
  const server = servers.find(s => s.id === serverId);

  const backToList = () => navigation.navigate('Login', { openServers: true });
  const toLogin = () => navigation.navigate('Login');

  const connectFlow = useConnectServer({
    onDone: toLogin,
    onNeedsType: (url, name) => navigation.navigate('ServerType', { url, name }),
  });

  const [name, setName] = useState(server?.name || '');
  const [type, setType] = useState<ServerType>(server?.type === 'demo' ? 'test' : server?.type || 'pro');
  const [address, setAddress] = useState(server ? displayServerUrl(server.url) : '');
  const [addressError, setAddressError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!server || saving) {
      return;
    }
    setSaving(true);
    try {
      let url: string | undefined;
      if (server.type !== 'demo') {
        const check = await checkNewAddress(server.id, address);
        if (check.status !== 'ok' && check.status !== 'unchanged') {
          setAddressError(locale.t(ADDRESS_ERROR_KEYS[check.status]));
          return;
        }
        url = check.url;
      }
      await update(server.id, { name, type: server.type === 'demo' ? undefined : type, url });
      backToList();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!server || saving) {
      return;
    }
    setSaving(true);
    try {
      const rest = await remove(server.id);
      if (rest.length) {
        backToList();
      } else {
        toLogin();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
    >
      <BackButton onPress={backToList} />
      <Text style={styles.title} accessibilityRole="header">
        {server ? locale.t('Server:Edit') : locale.t('Server:Add')}
      </Text>

      {server ? (
        <View>
          <Field
            label={locale.t('Server:Name')}
            value={name}
            onChangeText={setName}
            autoCorrect={false}
            returnKeyType="done"
            testID="server-name-input"
          />
          {server.type !== 'demo' ? (
            <>
              <Text style={[fieldStyles.label, styles.sectionLabel]}>{locale.t('Server:Type')}</Text>
              <View style={styles.types} accessibilityRole="radiogroup">
                {SELECTABLE_SERVER_TYPES.map(k => {
                  const sel = k === type;
                  return (
                    <TouchableOpacity
                      key={k}
                      onPress={() => setType(k)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: sel }}
                      testID={`type-${k}`}
                      style={[
                        styles.typeButton,
                        {
                          borderColor: sel ? C.navy : C.borderInput,
                          backgroundColor: sel ? C.lavenderSoft : C.white,
                        },
                      ]}
                    >
                      <Text style={styles.typeText}>{locale.t(typeStyle(k).labelKey)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}
          {server.type !== 'demo' ? (
            <View style={styles.sectionLabel}>
              <AddressField
                value={address}
                onChangeText={value => {
                  setAddress(value);
                  setAddressError(null);
                }}
                onSubmit={save}
                error={addressError}
              />
            </View>
          ) : (
            <>
              <Text style={[fieldStyles.label, styles.sectionLabel]}>
                {locale.t('Server:Address')}
              </Text>
              <Text style={styles.url}>{displayServerUrl(server.url)}</Text>
            </>
          )}

          {!confirming ? (
            <ActionButton
              text={locale.t('Server:Delete')}
              variant="dangerSoft"
              icon={<TrashIcon color={C.danger} />}
              onPress={() => setConfirming(true)}
              style={styles.deleteButton}
              testID="delete-button"
            />
          ) : (
            <View style={styles.confirm} accessibilityRole="alert" testID="delete-confirm">
              <View style={styles.confirmRow}>
                <View style={styles.confirmIcon}>
                  <AlertIcon color={C.white} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.confirmTitle}>{locale.t('Server:DeleteQuestion')}</Text>
                  <Text style={styles.confirmText}>{locale.t('Server:DeleteNote')}</Text>
                </View>
              </View>
              <View style={styles.confirmButtons}>
                <ActionButton
                  text={locale.t('Server:Cancel')}
                  variant="outline"
                  onPress={() => setConfirming(false)}
                  style={styles.flex}
                />
                <ActionButton
                  text={locale.t('Server:DeleteConfirm')}
                  variant="danger"
                  icon={<TrashIcon color={C.white} />}
                  onPress={confirmDelete}
                  loading={saving}
                  style={styles.flex}
                  testID="delete-confirm-button"
                />
              </View>
            </View>
          )}
        </View>
      ) : (
        <View>
          <AddressField
            value={connectFlow.address}
            onChangeText={connectFlow.setAddress}
            onSubmit={connectFlow.submit}
            error={connectFlow.error}
          />
          <Text style={[fieldStyles.help, styles.note]}>{locale.t('Server:ServerSends')}</Text>
        </View>
      )}

      <ActionButton
        text={server ? locale.t('Server:Save') : locale.t('Server:Connect')}
        onPress={server ? save : connectFlow.submit}
        loading={server ? saving && !confirming : connectFlow.connecting}
        style={styles.bottomButton}
        testID="form-submit"
      />
    </KeyboardAwareScrollView>
  );
};

export const formStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.white },
  content: { flexGrow: 1, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 22, fontWeight: '700', color: C.text, marginVertical: 16 },
  bottomButton: { marginTop: 'auto', minHeight: 50 },
});

const styles = StyleSheet.create({
  ...formStyles,
  flex: { flex: 1 },
  sectionLabel: { marginTop: 16, marginBottom: 6 },
  types: { flexDirection: 'row', gap: 8 },
  typeButton: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { color: C.navy, fontSize: 14, fontWeight: '500' },
  url: { fontSize: 14, color: '#3a3d5c' },
  note: { marginTop: 14 },
  deleteButton: { marginTop: 22 },
  confirm: {
    marginTop: 22,
    borderWidth: 1.5,
    borderColor: C.danger,
    borderRadius: 12,
    backgroundColor: C.dangerBg,
    padding: 14,
  },
  confirmRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  confirmIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: { fontSize: 15, fontWeight: '700', color: C.dangerDark },
  confirmText: { fontSize: 14, color: C.dangerDark },
  confirmButtons: { flexDirection: 'row', gap: 10, marginTop: 12 },
});

export default ServerForm;
