import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';

import { useAuth } from '@/context/auth';
import { errorMessage } from '@/lib/api';
import { useTheme } from '@/hooks/use-theme';

export default function LoginScreen() {
  const { signIn, register } = useAuth();
  const theme = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const canSubmit = !!email.trim() && !!password && (!isRegister || !!name.trim());

  async function submit() {
    if (loading || !canSubmit) return;
    setError('');
    setLoading(true);
    try {
      if (isRegister) await register(name.trim(), email.trim(), password);
      else await signIn(email.trim(), password);
      // No navigation needed: the protected-route guard redirects once the token is set.
    } catch (e) {
      setError(errorMessage(e));
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={[styles.flex, { backgroundColor: theme.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: theme.text }]}>IT311 Study Helper</Text>
        <Text style={{ color: theme.text }}>{isRegister ? 'Create an account.' : 'Sign in to continue.'}</Text>

        {isRegister && (
          <TextInput
            accessibilityLabel="Name"
            autoCapitalize="words"
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            value={name}
          />
        )}
        <TextInput
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          value={email}
        />
        <TextInput
          accessibilityLabel="Password"
          autoCapitalize="none"
          onChangeText={setPassword}
          onSubmitEditing={submit}
          placeholder="Password (min 8 characters)"
          secureTextEntry
          placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          value={password}
        />

        <Button
          disabled={loading || !canSubmit}
          onPress={submit}
          title={isRegister ? 'Create account' : 'Log in'}
        />
        {loading && <ActivityIndicator accessibilityLabel="Please wait" />}
        {error !== '' && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}

        <Pressable
          onPress={() => {
            setError('');
            setMode(isRegister ? 'login' : 'register');
          }}>
          <Text style={styles.link}>
            {isRegister ? 'Already have an account? Log in' : "No account? Create one"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { padding: 24, gap: 16, flexGrow: 1, justifyContent: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 26, fontWeight: '700' },
  input: { borderColor: '#94A3B8', borderRadius: 8, borderWidth: 1, padding: 12, fontSize: 16 },
  error: { color: '#B42318' },
  link: { color: '#2563EB', textAlign: 'center', marginTop: 8 },
});
