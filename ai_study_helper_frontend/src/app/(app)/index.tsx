import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';

import { useAuth } from '@/context/auth';
import { api, errorMessage } from '@/lib/api';
import { useTheme } from '@/hooks/use-theme';

export default function StudyHelperScreen() {
  const { user, signOut } = useAuth();
  const theme = useTheme();
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function generate() {
    const question = prompt.trim();
    if (loading || !question) return;

    setAnswer('');
    setError('');

    setLoading(true);

    try {
      const { data } = await api.post<{ text: string }>('/generate', { prompt: question });

      if (typeof data?.text === 'string' && data.text.trim()) {
        setAnswer(data.text);
      } else {
        setError('The backend returned no answer.');
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.screen}
      keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: theme.text }]}>IT311 Study Helper</Text>
      <Text style={{ color: theme.text }}>Signed in as {user?.email}</Text>
      <Button onPress={signOut} title="Log out" />
      <Text style={{ color: theme.text }}>Enter a question about an IT topic.</Text>
      <TextInput
        accessibilityLabel="Question"
        multiline
        maxLength={2000}
        onChangeText={setPrompt}
        placeholder="Explain an API in two sentences."
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
        value={prompt}
      />
      <Button disabled={loading || !prompt.trim()} onPress={generate} title="Generate" />
      {loading && <ActivityIndicator accessibilityLabel="Generating an answer" />}
      {error !== '' && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {answer !== '' && <Text selectable style={[styles.answer, { color: theme.text, backgroundColor: theme.backgroundElement }]}>{answer}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 24, gap: 16 },
  title: { fontSize: 26, fontWeight: '700' },
  input: {
    borderColor: '#94A3B8',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 100,
    padding: 12,
    textAlignVertical: 'top',
  },
  error: { color: '#B42318' },
  answer: { backgroundColor: '#F1F5F9', borderRadius: 8, padding: 16, fontSize: 16, lineHeight: 24 },
});