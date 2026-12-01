import axios from 'axios';
import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');

export default function StudyHelperScreen() {
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function generate() {
    const question = prompt.trim();
    if (loading || !question) return;

    setAnswer('');
    setError('');

    if (!API_URL) {
      setError('Set EXPO_PUBLIC_API_URL in the React Native .env file.');
      return;
    }

    setLoading(true);

    try {
      const { data } = await axios.post<{ text: string }>(
        `${API_URL}/api/generate`,
        { prompt: question },
        { headers: { Accept: 'application/json' }, timeout: 45000 },
      );

      if (typeof data?.text === 'string' && data.text.trim()) {
        setAnswer(data.text);
      } else {
        setError('The backend returned no answer.');
      }
    } catch (requestError) {
      const message = axios.isAxiosError<{ message?: string }>(requestError)
        ? requestError.response?.data?.message
        : undefined;

      setError(typeof message === 'string' ? message : 'Could not reach the backend. Check the server URL.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>IT311 Study Helper</Text>
      <Text>Enter a question about an IT topic.</Text>
      <TextInput
        accessibilityLabel="Question"
        multiline
        maxLength={2000}
        onChangeText={setPrompt}
        placeholder="Explain an API in two sentences."
        style={styles.input}
        value={prompt}
      />
      <Button disabled={loading || !prompt.trim()} onPress={generate} title="Generate" />
      {loading && <ActivityIndicator accessibilityLabel="Generating an answer" />}
      {error !== '' && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      {answer !== '' && <Text selectable style={styles.answer}>{answer}</Text>}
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