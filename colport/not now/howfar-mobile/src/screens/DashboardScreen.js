import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import StatCard from '../components/StatCard';
import PrimaryButton from '../components/PrimaryButton';
import { api, safeRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, radius, shadow, font } from '../theme';

const DashboardScreen = ({ onNavigate }) => {
  const { user } = useAuth();
  const [overview, setOverview] = useState({
    feeStatus: 'Paying',
    balance: 0,
    announcements: 0,
    upcoming: 0
  });

  useEffect(() => {
    const loadOverview = async () => {
      const { data } = await safeRequest(() => api.get('/students/overview'));
      if (data) {
        setOverview({
          feeStatus: data.feeStatus || 'Paying',
          balance: data.balance ?? 0,
          announcements: data.announcements ?? 0,
          upcoming: data.upcoming ?? 0
        });
      }
    };
    loadOverview();
  }, []);

  const name = user?.firstName || user?.lastName || 'Student';

  return (
    <ScreenLayout title="Dashboard" subtitle="Your current academic snapshot">
      <View style={styles.greeting}>
        <Text style={styles.greetingText}>
          Good day, <Text style={styles.greetingName}>{name}</Text>. Here is your snapshot.
        </Text>
      </View>

      <View style={styles.grid}>
        <StatCard
          label="Fee status"
          value={overview.feeStatus}
          helper={`Balance: GHS ${overview.balance}`}
          variant="blue"
        />
        <StatCard
          label="Announcements"
          value={overview.announcements}
          helper="Unread items"
          variant="green"
        />
        <StatCard
          label="Upcoming lectures"
          value={overview.upcoming}
          helper="Next 7 days"
          variant="red"
        />
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Pay fees" onPress={() => onNavigate('fees')} />
        <PrimaryButton label="View news" variant="secondary" onPress={() => onNavigate('news')} />
      </View>

      <View style={styles.highlight}>
        <Text style={styles.highlightTitle}>Admission & onboarding</Text>
        <Text style={styles.highlightText}>
          Complete your profile, accept your offer, and upload any requested documents.
        </Text>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  greeting: {
    marginBottom: spacing.md
  },
  greetingText: { color: colors.dark, fontSize: 14, fontFamily: font.medium },
  greetingName: { color: colors.blue, fontFamily: font.bold },
  grid: { marginTop: spacing.xs },
  actions: { gap: 12, marginTop: spacing.md },
  highlight: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  highlightTitle: { fontSize: 16, fontFamily: font.bold, color: colors.dark },
  highlightText: { fontSize: 13, color: colors.muted, marginTop: 6, fontFamily: font.medium }
});

export default DashboardScreen;
