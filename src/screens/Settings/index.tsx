import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import locale from '../../i18n/locale';
import { version } from '../../../package.json';
import { useAppDispatch, useAppSelector } from '../../../redux';
import { selectSelectedServer, setLanguage } from '../../../redux/user';
import { useUser } from '../../../hook/useUser';
import {
  LanguagePreference,
  applyLanguagePreference,
  loadLanguagePreference,
  saveLanguagePreference,
} from '../../helpers/getLanguajes';
import { C } from '../../components/server/theme';
import { BackButton, ServerLogo, ServerSummary } from '../../components/server/ServerParts';
import { ActionButton } from '../../components/server/FormParts';

const LANGUAGE_OPTIONS: { id: LanguagePreference; labelKey?: string; label?: string }[] = [
  { id: 'auto', labelKey: 'Settings:LanguageDevice' },
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' },
];

// Settings after login: app language and the server in use.
// The server can only be changed by logging out.
const Settings = ({ navigation }: any) => {
  const dispatch = useAppDispatch();
  const server = useAppSelector(selectSelectedServer);
  const { logout } = useUser();
  const [preference, setPreference] = useState<LanguagePreference>('auto');
  const [leaving, setLeaving] = useState(false);
  const chosen = useRef(false);

  useEffect(() => {
    loadLanguagePreference()
      .then(value => {
        // Do not overwrite a choice made while the saved one was loading
        if (!chosen.current) {
          setPreference(value);
        }
      })
      .catch(() => undefined);
  }, []);

  const chooseLanguage = async (value: LanguagePreference) => {
    chosen.current = true;
    setPreference(value);
    await saveLanguagePreference(value);
    dispatch(setLanguage(await applyLanguagePreference()));
  };

  const logoutAndChange = async () => {
    if (leaving) {
      return;
    }
    setLeaving(true);
    try {
      await logout({ changeServer: true });
    } finally {
      setLeaving(false);
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {locale.t('Settings')}
        </Text>
        <BackButton onPress={() => navigation?.goBack?.()} />
      </View>

      <Text style={styles.label}>{locale.t('Settings:Language')}</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {LANGUAGE_OPTIONS.map(option => {
          const sel = option.id === preference;
          return (
            <TouchableOpacity
              key={option.id}
              onPress={() => chooseLanguage(option.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              testID={`language-${option.id}`}
              style={[styles.segmentItem, sel ? styles.segmentSelected : null]}
            >
              <Text style={[styles.segmentText, { color: sel ? C.white : C.navy }]}>
                {option.labelKey ? locale.t(option.labelKey) : option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.note}>{locale.t('Settings:LanguageNote')}</Text>

      <Text style={[styles.label, styles.sectionGap]}>{locale.t('Server:Server')}</Text>
      {server ? (
        <View style={styles.serverCard} testID="settings-server">
          <ServerLogo server={server} width={84} height={40} />
          <ServerSummary server={server} />
        </View>
      ) : null}
      <Text style={styles.note}>{locale.t('Settings:ChangeServerNote')}</Text>
      <ActionButton
        text={locale.t('Settings:LogoutAndChange')}
        variant="outline"
        onPress={logoutAndChange}
        loading={leaving}
        style={styles.changeButton}
        testID="logout-and-change"
      />

      <Text style={styles.footer}>{locale.t('AppFooter', { version })}</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.white },
  content: { flexGrow: 1, padding: 20, width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontSize: 26, fontWeight: '500', color: C.text },
  label: { fontSize: 13, color: C.textSoft, marginTop: 26, marginBottom: 6 },
  sectionGap: { marginTop: 26 },
  segment: { flexDirection: 'row', backgroundColor: C.lavenderSoft, borderRadius: 12, padding: 4 },
  segmentItem: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: { backgroundColor: C.navy },
  segmentText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 13, color: C.textMuted, marginTop: 8 },
  serverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
  },
  changeButton: { marginTop: 10, minHeight: 46 },
  footer: { marginTop: 'auto', paddingTop: 24, textAlign: 'center', fontSize: 12, color: C.label },
});

export default Settings;
