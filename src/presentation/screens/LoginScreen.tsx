import React, { useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { failureMessage } from '../../core/result';
import type { Failure } from '../../core/result';
import type { ThemeTokens } from '../../domain/theme';
import { useSession } from '../providers/SessionProvider';
import { useTheme } from '../providers/ThemeProvider';
import { useThemedStyles } from '../providers/useThemedStyles';

// Figma login background (assets/images/welcome-backdrop@1x/2x/3x.png).
const BACKDROP = require('../../../assets/images/welcome-backdrop.png');

const makeStyles = (t: ThemeTokens) => ({
  screen: { flex: 1, backgroundColor: t.brandPrimaryDeep },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 24,
  },
  badge: {
    fontSize: 40,
    fontWeight: '800' as const,
    color: t.textOnPrimary,
    marginBottom: 24,
  },
  notice: {
    width: '100%' as const,
    maxWidth: 480,
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: t.overlayWhite18,
  },
  noticeText: {
    fontSize: 16,
    color: t.textOnPrimary,
    textAlign: 'center' as const,
  },
  card: {
    width: '100%' as const,
    maxWidth: 480,
    padding: 28,
    borderRadius: 20,
    backgroundColor: t.bgSurface,
  },
  welcome: { fontSize: 16, color: t.textLight, marginBottom: 4 },
  heading: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: t.textDark,
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: t.textSecondary,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 12,
    borderColor: t.bgBorderStrong,
    backgroundColor: t.bgSurface,
    paddingHorizontal: 12,
  },
  fieldError: { borderColor: t.statusDanger },
  icon: { fontSize: 18, marginRight: 8, color: t.iconSecondary },
  input: { flex: 1, fontSize: 16, color: t.textPrimary, paddingVertical: 12 },
  eye: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  eyeText: { fontSize: 14, color: t.textLink },
  errorText: { fontSize: 14, color: t.textDanger, marginTop: 4 },
  gap: { height: 16 },
  button: {
    minHeight: 52,
    marginTop: 24,
    borderRadius: 26,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.brandPrimaryHi,
  },
  buttonOff: { opacity: 0.7 },
  buttonText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: t.textOnPrimary,
  },
  message: {
    fontSize: 15,
    color: t.textDanger,
    textAlign: 'center' as const,
    marginTop: 16,
  },
  retry: {
    minHeight: 44,
    marginTop: 12,
    borderRadius: 22,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.tintBlue,
  },
  retryText: { fontSize: 16, fontWeight: '600' as const, color: t.textLink },
});

export function LoginScreen() {
  const styles = useThemedStyles(makeStyles);
  const { tokens } = useTheme();
  const { state, session } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    username?: string;
    password?: string;
  }>({});
  const [failure, setFailure] = useState<Failure | null>(null);

  const submit = async () => {
    const errors: { username?: string; password?: string } = {};
    if (username.trim().length === 0) {
      errors.username = 'Enter your username.';
    }
    if (password.length === 0) {
      errors.password = 'Enter your password.';
    }
    setFieldErrors(errors);
    setFailure(null);
    if (errors.username || errors.password) {
      return;
    }
    setLoading(true);
    const result = await session.signIn(username.trim(), password);
    setLoading(false);
    if (result.ok) {
      setPassword('');
      return;
    }
    if (result.failure.kind === 'rejected') {
      setPassword('');
    }
    setFailure(result.failure);
  };

  const canRetry =
    failure !== null &&
    (failure.kind === 'network' || failure.kind === 'server');

  return (
    <ImageBackground
      testID="login-backdrop"
      source={BACKDROP}
      resizeMode="cover"
      style={styles.screen}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.badge}>ConnectMGA</Text>
          {state.notice ? (
            <View testID="login-notice" style={styles.notice}>
              <Text style={styles.noticeText}>{state.notice}</Text>
            </View>
          ) : null}
          <View style={styles.card}>
            <Text style={styles.welcome}>Hey, Welcome</Text>
            <Text accessibilityRole="header" style={styles.heading}>
              Login
            </Text>

            <Text style={styles.label}>Username</Text>
            <View
              style={[styles.field, fieldErrors.username && styles.fieldError]}
            >
              <Text style={styles.icon} importantForAccessibility="no">
                👤
              </Text>
              <TextInput
                testID="login-username"
                accessibilityLabel="Username"
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                editable={!loading}
                placeholder="Username"
                placeholderTextColor={tokens.textLight}
                returnKeyType="next"
              />
            </View>
            {fieldErrors.username ? (
              <Text testID="login-error-username" style={styles.errorText}>
                {fieldErrors.username}
              </Text>
            ) : null}

            <View style={styles.gap} />
            <Text style={styles.label}>Password</Text>
            <View
              style={[styles.field, fieldErrors.password && styles.fieldError]}
            >
              <Text style={styles.icon} importantForAccessibility="no">
                🔒
              </Text>
              <TextInput
                testID="login-password"
                accessibilityLabel="Password"
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                placeholder="Password"
                placeholderTextColor={tokens.textLight}
                returnKeyType="go"
                onSubmitEditing={submit}
              />
              <Pressable
                testID="login-toggle-password"
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? 'Hide password' : 'Show password'
                }
                accessibilityState={{ checked: showPassword }}
                onPress={() => setShowPassword(shown => !shown)}
                style={styles.eye}
              >
                <Text style={styles.eyeText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
            </View>
            {fieldErrors.password ? (
              <Text testID="login-error-password" style={styles.errorText}>
                {fieldErrors.password}
              </Text>
            ) : null}

            <Pressable
              testID="login-submit"
              accessibilityRole="button"
              accessibilityLabel="Login"
              accessibilityState={{ disabled: loading, busy: loading }}
              disabled={loading}
              onPress={submit}
              style={[styles.button, loading && styles.buttonOff]}
            >
              {loading ? (
                <ActivityIndicator
                  testID="login-spinner"
                  color={tokens.textOnPrimary}
                />
              ) : (
                <Text style={styles.buttonText}>Login</Text>
              )}
            </Pressable>

            {failure ? (
              <Text testID="login-error-message" style={styles.message}>
                {failureMessage(failure)}
              </Text>
            ) : null}
            {canRetry ? (
              <Pressable
                testID="login-retry"
                accessibilityRole="button"
                accessibilityLabel="Retry"
                onPress={submit}
                style={styles.retry}
              >
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
