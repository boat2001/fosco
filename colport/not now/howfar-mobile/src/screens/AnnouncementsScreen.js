import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import { api, safeRequest } from '../lib/api';
import { colors, spacing, radius, shadow, font } from '../theme';

const AnnouncementsScreen = () => {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data, error: loadError } = await safeRequest(() => api.get('/announcements/feed'));
      if (data) {
        const list = Array.isArray(data) ? data : data.items || [];
        setItems(list);
      } else if (loadError) {
        setError(loadError);
      }
    };
    load();
  }, []);

  const markRead = async (id) => {
    await safeRequest(() => api.post(`/announcements/${id}/read`));
  };

  return (
    <ScreenLayout title="Announcements" subtitle="Official updates from your college">
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.map((item) => (
        <TouchableOpacity
          key={item.id || item._id}
          style={styles.card}
          onPress={() => markRead(item.id || item._id)}
        >
          <Text style={styles.title}>{item.title || 'Announcement'}</Text>
          <Text style={styles.summary}>{item.summary || item.message || ''}</Text>
          <Text style={styles.meta}>{item.audience || 'All students'}</Text>
        </TouchableOpacity>
      ))}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  title: { fontSize: 15, fontFamily: font.bold, color: colors.dark },
  summary: { fontSize: 12, color: colors.muted, marginTop: 6, fontFamily: font.medium },
  meta: { fontSize: 11, color: colors.blue, marginTop: 8, fontFamily: font.semibold },
  error: { color: colors.red, marginBottom: spacing.sm, fontFamily: font.medium }
});

export default AnnouncementsScreen;
