import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import PrimaryButton from '../components/PrimaryButton';
import { api, safeRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, radius, shadow, font } from '../theme';

const ProfileScreen = () => {
  const { user, updateUser, logout } = useAuth();
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  const handleSave = async () => {
    const { data, error } = await safeRequest(() => api.patch('/users/me', form));
    if (error) {
      setMessage(error);
      return;
    }
    await updateUser(data);
    setMessage('Profile saved');
  };

  return (
    <ScreenLayout title="Profile" subtitle="Manage your personal information">
      <View style={styles.card}>
        <View style={styles.field}>
          <Text style={styles.label}>First name</Text>
          <TextInput
            style={styles.input}
            value={form.firstName}
            onChangeText={(value) => setForm((prev) => ({ ...prev, firstName: value }))}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Last name</Text>
          <TextInput
            style={styles.input}
            value={form.lastName}
            onChangeText={(value) => setForm((prev) => ({ ...prev, lastName: value }))}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(value) => setForm((prev) => ({ ...prev, phone: value }))}
          />
        </View>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <PrimaryButton label="Save changes" onPress={handleSave} />
        <View style={{ marginTop: 12 }}>
          <PrimaryButton label="Logout" variant="ghost" onPress={logout} />
        </View>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.md
  },
  field: { marginBottom: spacing.sm },
  label: { fontSize: 12, color: colors.dark, marginBottom: spacing.xs, fontFamily: font.semibold },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border
  },
  message: { marginTop: 10, color: colors.green, fontFamily: font.semibold }
});

export default ProfileScreen;
