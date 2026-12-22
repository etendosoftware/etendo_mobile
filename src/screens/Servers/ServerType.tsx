import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { show } from 'etendo-ui-library/dist-native/components/alert/AlertManager';
import locale from '../../i18n/locale';
import { useServers } from '../../../hook/useServers';
import { SELECTABLE_SERVER_TYPES, ServerType as Type } from '../../servers/types';
import { displayServerUrl } from '../../servers/url';
import { C, typeStyle } from '../../components/server/theme';
import { CheckCircleIcon } from '../../components/server/icons';
import { BackButton, Radio, ServerTag } from '../../components/server/ServerParts';
import { ActionButton, Field } from '../../components/server/FormParts';
import { formStyles } from './ServerForm';

// The server answered but does not report its type: the user picks it.
// Nothing is preselected and Save stays disabled until a type is chosen.
const ServerType = ({ navigation, route }: any) => {
  const url: string = route?.params?.url || '';
  const { add } = useServers();
  const [name, setName] = useState<string>(route?.params?.name || '');
  const [type, setType] = useState<Type | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!type || saving) {
      return;
    }
    setSaving(true);
    try {
      const server = await add({ url, name, type });
      show(`${locale.t('Server:Added')}: ${server.name}`, 'success');
      navigation.navigate('Login');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      style={formStyles.page}
      contentContainerStyle={formStyles.content}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
    >
      <BackButton onPress={() => navigation.goBack()} />
      <View style={styles.ok} testID="connection-ok">
        <CheckCircleIcon color={C.okText} />
        <Text style={styles.okText}>
          <Text style={styles.bold}>{locale.t('Server:ConnectionOk')}</Text>
          {' · '}
          {displayServerUrl(url)}
        </Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {locale.t('Server:TypeTitle')}
      </Text>
      <Text style={styles.help}>{locale.t('Server:TypeHelp')}</Text>
      <View style={styles.options} accessibilityRole="radiogroup">
        {SELECTABLE_SERVER_TYPES.map(k => {
          const sel = k === type;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setType(k)}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              testID={`type-option-${k}`}
              style={[
                styles.option,
                { borderColor: sel ? C.navy : C.borderInput, backgroundColor: sel ? C.selectedBg : C.white },
              ]}
            >
              <Radio selected={sel} />
              <Text style={styles.optionText}>{locale.t(typeStyle(k).labelKey)}</Text>
              <ServerTag type={k} />
            </TouchableOpacity>
          );
        })}
      </View>
      <Field
        label={locale.t('Server:Name')}
        value={name}
        onChangeText={setName}
        autoCorrect={false}
        containerStyle={styles.name}
        testID="server-name-input"
      />
      <ActionButton
        text={locale.t('Server:Save')}
        onPress={save}
        disabled={!type}
        loading={saving}
        style={formStyles.bottomButton}
        testID="type-save"
      />
    </KeyboardAwareScrollView>
  );
};

const styles = StyleSheet.create({
  ok: {
    marginTop: 18,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: C.okBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  okText: { flex: 1, color: C.okText, fontSize: 14 },
  bold: { fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '700', color: C.text, marginTop: 18, marginBottom: 6 },
  help: { fontSize: 14, color: C.textSoft, marginBottom: 14 },
  options: { gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  optionText: { flex: 1, color: C.navy, fontSize: 15, fontWeight: '500' },
  name: { marginTop: 18 },
});

export default ServerType;
