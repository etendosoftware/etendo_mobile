import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { OBRest } from 'etrest';
import { show } from 'etendo-ui-library/dist-native/components/alert/AlertManager';
import locale from '../../i18n/locale';
import { Version } from '../../ob-api/objects';
import { isTablet } from '../../helpers/IsTablet';
import { References } from '../../constants/References';
import { internetIsAvailable } from '../../utils';
import { useUser, LAST_USERNAME_KEY } from '../../../hook/useUser';
import { addDemoServer, useServers } from '../../../hook/useServers';
import { useConnectServer } from '../../../hook/useConnectServer';
import { useAppDispatch, useAppSelector } from '../../../redux';
import { selectOpenServerList, setOpenServerList } from '../../../redux/user';
import { setError, setIsDemo, setLoadingScreen, selectError } from '../../../redux/window';
import { Server } from '../../servers/types';
import { C } from '../../components/server/theme';
import { ChevronDownIcon, EyeIcon } from '../../components/server/icons';
import { ServerLogo, ServerTag, TestBanner } from '../../components/server/ServerParts';
import { ActionButton, AddressField, Field, fieldStyles } from '../../components/server/FormParts';
import ServerSheet from '../../components/server/ServerSheet';

const MIN_CORE_VERSION = '3.0.202201';
const { AdminUsername, AdminPassword } = References;
const backgroundTabletImg = require('../../img/tablet-background.png');
const backgroundMobileImg = require('../../img/background.png');
const etendoLogo = require('../../../assets/etendo-logotype.png');

// -1 if v1 < v2, 0 if equal, 1 if v1 > v2 (numeric dot-separated versions).
export const versionCompare = (v1: string, v2: string): number => {
  const a = String(v1 || '').split('.').map(Number);
  const b = String(v2 || '').split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x !== y) {
      return x > y ? 1 : -1;
    }
  }
  return 0;
};

// Message for a failed login: network problems are told apart from bad
// credentials.
export const loginErrorKey = (error: any): string => {
  const message = String(error?.message || error || '');
  if (message.includes('OBRest instance not initialized')) {
    return 'LoginScreen:URLNotFound';
  }
  if (/Network Error|timeout|ECONNABORTED|Network request failed/i.test(message)) {
    return 'LoginScreen:NetworkError';
  }
  return 'ErrorUserPassword';
};

// Hero background + white rounded card, shared by both login states.
const LoginFrame = ({ children }: { children: React.ReactNode }) => {
  const { height, width } = useWindowDimensions();
  const tablet = isTablet();
  const heroHeight = tablet ? Math.min(240, height * 0.22) : Math.min(185, height * 0.22);
  return (
    <KeyboardAwareScrollView
      style={styles.flex}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
      extraScrollHeight={24}
      testID="login-scroll"
    >
      <Image
        source={tablet ? backgroundTabletImg : backgroundMobileImg}
        style={[styles.hero, { width, height: heroHeight + 60 }]}
        resizeMode="cover"
      />
      <View
        style={[
          styles.card,
          { marginTop: heroHeight },
          tablet ? styles.cardTablet : null,
        ]}
      >
        {children}
        <Text style={styles.copyright}>{locale.t('Copyright')}</Text>
      </View>
    </KeyboardAwareScrollView>
  );
};

// First run, no servers yet: connect with a single address.
const ConnectFirstServer = ({ navigation, onDemo, demoLoading }) => {
  const { address, setAddress, error, connecting, submit } = useConnectServer({
    onDone: () => undefined,
    onNeedsType: (url, name) => navigation.navigate('ServerType', { url, name }),
  });
  return (
    <LoginFrame>
      <Image source={etendoLogo} style={styles.etendoLogo} accessibilityLabel="Etendo" />
      <Text style={styles.title} accessibilityRole="header">
        {locale.t('Server:ConnectTitle')}
      </Text>
      <Text style={styles.subtitle}>{locale.t('Server:ConnectSubtitle')}</Text>
      <AddressField value={address} onChangeText={setAddress} onSubmit={submit} error={error} />
      <ActionButton
        text={locale.t('Server:Connect')}
        onPress={submit}
        loading={connecting}
        style={styles.mainButton}
        testID="connect-button"
      />
      <Text style={styles.askAdmin}>{locale.t('Server:AskAdmin')}</Text>
      <ActionButton
        text={locale.t('Server:TryDemo')}
        onPress={onDemo}
        loading={demoLoading}
        variant="soft"
        style={styles.demoButton}
        testID="demo-button"
      />
    </LoginFrame>
  );
};

const Login = ({ navigation, route }: any) => {
  const dispatch = useAppDispatch();
  const error = useAppSelector(selectError);
  const openServerListFlag = useAppSelector(selectOpenServerList);
  const { login, getImageProfile } = useUser();
  const { servers, selected, select } = useServers();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const busy = useRef(false);
  const passwordRef = useRef<TextInput>(null);

  // The last user is remembered
  useEffect(() => {
    AsyncStorage.getItem(LAST_USERNAME_KEY)
      .then(value => value && setUsername(value))
      .catch(() => undefined);
  }, []);

  // "Log out and change server" and "Back" from the server form open the list
  useFocusEffect(
    useCallback(() => {
      if (openServerListFlag || route?.params?.openServers) {
        setSheetVisible(true);
        dispatch(setOpenServerList(false));
        navigation?.setParams?.({ openServers: undefined });
      }
    }, [openServerListFlag, route?.params?.openServers, dispatch, navigation]),
  );

  const profileData = () => ({
    userId: OBRest.getInstance()?.getOBContext?.()?.getUserId?.(),
  });

  const checkCoreCompatibility = async () => {
    try {
      const coreVersion = (await Version.getVersion()).data[0].coreVersion;
      return versionCompare(MIN_CORE_VERSION, coreVersion) > 0;
    } catch {
      return false;
    }
  };

  const runOnce = async (fn: () => Promise<void>) => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    try {
      await fn();
    } finally {
      busy.current = false;
    }
  };

  const submitLogin = () =>
    runOnce(async () => {
      if (!(await internetIsAvailable())) {
        show(locale.t('NoInternetConnection'), 'error');
        return;
      }
      if (!selected) {
        show(locale.t('Server:NoServer'), 'error');
        setSheetVisible(true);
        return;
      }
      setSubmitting(true);
      dispatch(setError(false));
      try {
        dispatch(setLoadingScreen(true));
        await login(username.trim(), password);
        const outdated = await checkCoreCompatibility();
        if (!outdated) {
          await getImageProfile(profileData() as any);
        }
      } catch (err) {
        dispatch(setError(true));
        show(locale.t(loginErrorKey(err)), 'error');
      } finally {
        dispatch(setLoadingScreen(false));
        setSubmitting(false);
      }
    });

  const demo = () =>
    runOnce(async () => {
      if (!(await internetIsAvailable())) {
        show(locale.t('NoInternetConnection'), 'error');
        return;
      }
      setDemoLoading(true);
      try {
        dispatch(setLoadingScreen(true));
        await addDemoServer(dispatch);
        await AsyncStorage.setItem('isDemoTry', References.YES);
        dispatch(setIsDemo(true));
        await login(AdminUsername, AdminPassword);
        await getImageProfile(profileData() as any);
      } catch (err) {
        show(locale.t('LoginScreen:NetworkError'), 'error');
      } finally {
        dispatch(setLoadingScreen(false));
        setDemoLoading(false);
      }
    });

  const chooseServer = async (server: Server) => {
    setSheetVisible(false);
    if (server.id !== selected?.id) {
      await select(server.id);
    }
  };

  const editServer = (server: Server) => {
    setSheetVisible(false);
    navigation.navigate('ServerForm', { serverId: server.id });
  };

  const addServer = () => {
    setSheetVisible(false);
    navigation.navigate('ServerForm', {});
  };

  if (!servers.length) {
    return <ConnectFirstServer navigation={navigation} onDemo={demo} demoLoading={demoLoading} />;
  }

  return (
    <LoginFrame>
      <TouchableOpacity
        style={styles.serverChip}
        onPress={() => setSheetVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`${locale.t('Server:Change')}: ${selected?.name || ''}`}
        testID="server-chip"
      >
        <View style={styles.flexShrink}>
          <Text style={styles.chipLabel}>{locale.t('Server:Server')}</Text>
          <Text style={styles.chipName} numberOfLines={1} ellipsizeMode="tail">
            {selected?.name || locale.t('Server:NoServer')}
          </Text>
        </View>
        {selected ? <ServerTag type={selected.type} /> : null}
        <ChevronDownIcon />
      </TouchableOpacity>
      <TestBanner type={selected?.type} style={styles.testBanner} />
      <ServerLogo server={selected} style={styles.companyLogo} />
      <Text style={styles.title} accessibilityRole="header">
        {locale.t('Login:Welcome')}
      </Text>
      <Text style={styles.subtitle}>{locale.t('EnterCredentials')}</Text>
      <Field
        label={locale.t('User')}
        value={username}
        onChangeText={value => {
          setUsername(value);
          if (error) dispatch(setError(false));
        }}
        placeholder={locale.t('User')}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
        autoComplete="username"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
        style={error ? fieldStyles.inputError : null}
        testID="username-input"
      />
      <View style={styles.passwordBlock}>
        <Text style={fieldStyles.label}>{locale.t('Password')}</Text>
        <View>
          <TextInput
            ref={passwordRef}
            value={password}
            onChangeText={value => {
              setPassword(value);
              if (error) dispatch(setError(false));
            }}
            placeholder={locale.t('Password')}
            placeholderTextColor={C.label}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="password"
            autoComplete="password"
            returnKeyType="go"
            onSubmitEditing={submitLogin}
            accessibilityLabel={locale.t('Password')}
            style={[fieldStyles.input, styles.passwordInput, error ? fieldStyles.inputError : null]}
            testID="password-input"
          />
          <TouchableOpacity
            style={styles.eye}
            onPress={() => setShowPassword(v => !v)}
            accessibilityRole="button"
            accessibilityLabel={locale.t('Login:ShowPassword')}
            accessibilityState={{ checked: showPassword }}
          >
            <EyeIcon off={showPassword} />
          </TouchableOpacity>
        </View>
      </View>
      <ActionButton
        text={locale.t('Log in')}
        onPress={submitLogin}
        loading={submitting}
        style={styles.loginButton}
        testID="login-button"
      />
      <ServerSheet
        visible={sheetVisible}
        servers={servers}
        selectedId={selected?.id}
        onClose={() => setSheetVisible(false)}
        onSelect={chooseServer}
        onEdit={editServer}
        onAdd={addServer}
      />
    </LoginFrame>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: C.white },
  scrollContent: { flexGrow: 1 },
  flexShrink: { flex: 1, minWidth: 0 },
  hero: { position: 'absolute', top: 0, left: 0 },
  card: {
    flex: 1,
    backgroundColor: C.white,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingTop: 24,
    paddingHorizontal: 22,
    paddingBottom: 14,
  },
  cardTablet: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  etendoLogo: { width: 64, height: 64, alignSelf: 'center', marginTop: 8, marginBottom: 12 },
  companyLogo: { alignSelf: 'center', marginTop: 20, marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: C.text, textAlign: 'center' },
  subtitle: {
    fontSize: 15,
    color: C.textSoft,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  mainButton: { marginTop: 18 },
  askAdmin: { marginTop: 12, textAlign: 'center', fontSize: 13, color: C.textMuted },
  demoButton: { marginTop: 14, alignSelf: 'center', minHeight: 44 },
  serverChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.lavender,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 48,
  },
  chipLabel: { fontSize: 12, color: C.textSoft },
  chipName: { fontSize: 15, fontWeight: '700', color: C.text },
  testBanner: { marginTop: 10 },
  passwordBlock: { marginTop: 12 },
  passwordInput: { paddingRight: 48 },
  eye: {
    position: 'absolute',
    right: 2,
    top: 2,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButton: { marginTop: 20 },
  copyright: { marginTop: 'auto', paddingTop: 16, textAlign: 'center', fontSize: 12, color: C.label },
});

export default Login;
