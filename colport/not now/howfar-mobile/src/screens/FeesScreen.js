import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import PrimaryButton from '../components/PrimaryButton';
import { api, safeRequest } from '../lib/api';
import { colors, spacing, radius, shadow, font } from '../theme';

const FeesScreen = () => {
  const [summary, setSummary] = useState({
    totalAmount: 0,
    paidAmount: 0,
    balance: 0,
    dueDate: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFees = async () => {
      const { data } = await safeRequest(() => api.get('/fees/summary'));
      if (data) {
        setSummary({
          totalAmount: data.totalAmount ?? 0,
          paidAmount: data.paidAmount ?? 0,
          balance: data.balance ?? 0,
          dueDate: data.dueDate || ''
        });
      }
    };
    loadFees();
  }, []);

  const handlePayNow = async () => {
    setLoading(true);
    setError('');
    const { data, error: payError } = await safeRequest(() =>
      api.post('/payments/initialize', { amount: summary.balance || summary.totalAmount })
    );
    if (payError) {
      setError(payError);
      setLoading(false);
      return;
    }
    const url = data?.authorization_url || data?.data?.authorization_url;
    if (url) {
      setError('Open the payment link in your browser to complete payment.');
    }
    setLoading(false);
  };

  return (
    <ScreenLayout title="Fees" subtitle="Track your payments and outstanding balance">
      <Text style={styles.greeting}>How far with fees this year? Get the details.</Text>
      <View style={styles.divider} />

      <View style={styles.statusRow}>
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Status</Text>
          <Text style={styles.statusValue}>Paying</Text>
        </View>
        {summary.dueDate ? (
          <View style={styles.statusCardAlt}>
            <Text style={styles.statusTitle}>Due date</Text>
            <Text style={styles.statusValueAlt}>{summary.dueDate}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.payNowCard}>
        <Text style={styles.payNowText}>Pay your fees here.</Text>
        <PrimaryButton
          label={loading ? 'Starting...' : 'Pay now'}
          onPress={handlePayNow}
          disabled={loading}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.amounts}>
        <View style={[styles.amountCard, styles.amountBlue]}>
          <Text style={styles.amountLabel}>Total fees</Text>
          <Text style={styles.amountValue}>GHS {summary.totalAmount}</Text>
        </View>
        <View style={[styles.amountCard, styles.amountGreen]}>
          <Text style={styles.amountLabel}>Paid</Text>
          <Text style={styles.amountValue}>GHS {summary.paidAmount}</Text>
        </View>
        <View style={[styles.amountCard, styles.amountRed]}>
          <Text style={styles.amountLabel}>Balance</Text>
          <Text style={styles.amountValue}>GHS {summary.balance}</Text>
        </View>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  greeting: { color: colors.dark, fontSize: 13, fontFamily: font.medium, marginBottom: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginBottom: spacing.md },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  statusCard: {
    flex: 1,
    backgroundColor: colors.dark,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadow.sm
  },
  statusCardAlt: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  statusTitle: { color: colors.surface, fontSize: 12, fontFamily: font.semibold },
  statusValue: { color: colors.surface, fontSize: 16, fontFamily: font.bold, marginTop: 6 },
  statusValueAlt: { color: colors.dark, fontSize: 14, fontFamily: font.bold, marginTop: 6 },
  payNowCard: {
    backgroundColor: colors.lightBlue,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md
  },
  payNowText: { color: colors.dark, fontSize: 14, fontFamily: font.semibold, marginBottom: spacing.sm },
  amounts: { gap: spacing.sm },
  amountCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  amountBlue: { backgroundColor: colors.blue },
  amountGreen: { backgroundColor: colors.green },
  amountRed: { backgroundColor: colors.red },
  amountLabel: { color: colors.surface, fontSize: 12, fontFamily: font.semibold },
  amountValue: { color: colors.surface, fontSize: 20, fontFamily: font.bold, marginTop: 6 },
  error: { color: colors.red, marginBottom: spacing.sm, fontFamily: font.medium }
});

export default FeesScreen;
