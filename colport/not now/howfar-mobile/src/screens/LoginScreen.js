import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Image } from 'react-native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import PrimaryButton from '../components/PrimaryButton';
import { colors, radius, shadow, spacing, font } from '../theme';

const LoginScreen = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    if (!collegeId.trim()) {
      setError('College ID is required.');
      return;
    }
    setLoading(true);
    try {
      const session = await api.post('/auth/student/login', { email, password, collegeId: collegeId.trim() });
      await login(session);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <View style={styles.brandRow}>
          <Text style={styles.brandTitle}>H</Text>
          <Image style={styles.brandLogo} source={require('../../assets/howfar-logo-nobg.png')} />
          <Text style={styles.brandTitle}>wfar</Text>
        </View>
        <Text style={styles.brandTagline}>your college in your pocket.</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.field}>
          <Text style={styles.label}>Email or Index Number</Text>
          <TextInput
            style={styles.input}
            placeholder="eg. student@college.edu.gh or CSC/001"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>College ID</Text>
          <TextInput
            style={styles.input}
            placeholder="eg. foso"
            autoCapitalize="none"
            value={collegeId}
            onChangeText={setCollegeId}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="eg. P4s5w0rd"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton
          label={loading ? 'Logging in...' : 'Login'}
          onPress={handleLogin}
          disabled={loading}
        />
        <Text style={styles.helpText}>Use your official student credentials to sign in.</Text>
        <View style={styles.helpLinks}>
          <Text style={styles.helpLink}>Forgot password?</Text>
          <Text style={styles.helpLink}>Difficulties logging in? Learn more.</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.gray,
    justifyContent: 'center'
  },
  brand: { alignItems: 'center', marginBottom: spacing.lg },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brandTitle: { fontSize: 28, color: colors.dark, fontFamily: font.semibold },
  brandLogo: { width: 22, height: 22, marginBottom: -4, marginHorizontal: 2 },
  brandTagline: { fontSize: 13, color: colors.muted, marginTop: spacing.xs, fontFamily: font.medium },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.lg
  },
  field: { marginBottom: spacing.sm },
  label: { fontSize: 12, color: colors.dark, marginBottom: spacing.xs, fontFamily: font.semibold },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border
  },
  error: { color: colors.red, marginBottom: spacing.sm, fontFamily: font.medium },
  helpText: { marginTop: spacing.md, color: colors.muted, fontSize: 12, fontFamily: font.medium },
  helpLinks: { marginTop: spacing.sm, alignItems: 'flex-end' },
  helpLink: { color: colors.muted, fontSize: 12, marginTop: 4 }
});

export default LoginScreen;
