import React, { forwardRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import locale from '../../i18n/locale';
import { C } from './theme';

export const fieldStyles = StyleSheet.create({
  label: { fontSize: 13, color: C.label, marginBottom: 4 },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: C.borderInput,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: C.text,
    backgroundColor: C.white,
  },
  inputError: { borderColor: C.danger },
  help: { fontSize: 13, color: C.textMuted, marginTop: 5 },
  error: { fontSize: 13, color: C.danger, marginTop: 6 },
});

type FieldProps = TextInputProps & {
  label: string;
  help?: string;
  error?: string | null;
  containerStyle?: ViewStyle;
};

// Labelled text field with optional help and error lines.
export const Field = forwardRef<TextInput, FieldProps>(
  ({ label, help, error, containerStyle, style, ...input }, ref) => (
    <View style={containerStyle}>
      <Text style={fieldStyles.label}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={C.label}
        accessibilityLabel={label}
        style={[fieldStyles.input, error ? fieldStyles.inputError : null, style]}
        {...input}
      />
      {help ? <Text style={fieldStyles.help}>{help}</Text> : null}
      {error ? (
        <Text style={fieldStyles.error} accessibilityRole="alert" testID="field-error">
          {error}
        </Text>
      ) : null}
    </View>
  ),
);

// Server address field: URL keyboard, no capitalization or autocorrect,
// Enter submits.
export const AddressField = forwardRef<
  TextInput,
  { value: string; onChangeText: (v: string) => void; onSubmit: () => void; error?: string | null; editable?: boolean }
>(({ value, onChangeText, onSubmit, error, editable = true }, ref) => (
  <Field
    ref={ref}
    label={locale.t('Server:Address')}
    help={locale.t(Platform.OS === 'ios' ? 'Server:AddressHelpIos' : 'Server:AddressHelp')}
    error={error}
    value={value}
    onChangeText={onChangeText}
    onSubmitEditing={onSubmit}
    placeholder={locale.t('Server:AddressPlaceholder')}
    keyboardType="url"
    textContentType="URL"
    autoCapitalize="none"
    autoCorrect={false}
    autoComplete="off"
    spellCheck={false}
    returnKeyType="go"
    editable={editable}
    testID="address-input"
  />
));

type ButtonVariant = 'primary' | 'outline' | 'soft' | 'danger' | 'dangerSoft';

const VARIANTS: Record<ButtonVariant, { bg: string; color: string; border?: string }> = {
  primary: { bg: C.navy, color: C.white },
  outline: { bg: C.white, color: C.navy, border: C.navy },
  soft: { bg: C.lavender, color: C.navy },
  danger: { bg: C.danger, color: C.white },
  dangerSoft: { bg: C.dangerBg, color: C.danger, border: C.danger },
};

// Full-width button. While `loading` it shows a spinner and ignores taps, so a
// double tap does not repeat the action.
export const ActionButton = ({
  text,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
  testID,
}: {
  text: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
}) => {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;
  return (
    <TouchableOpacity
      onPress={inactive ? undefined : onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      testID={testID}
      style={[
        styles.button,
        {
          backgroundColor: disabled && variant === 'primary' ? C.disabled : v.bg,
          borderColor: v.border || 'transparent',
          borderWidth: v.border ? 1.5 : 0,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.color} />
      ) : (
        <>
          {icon}
          <Text style={[styles.buttonText, { color: v.color }]}>{text}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
});
