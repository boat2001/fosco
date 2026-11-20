import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, shadow, font } from '../theme';

const StatCard = ({ label, value, helper, variant = 'blue' }) => {
  return (
    <View style={[styles.card, styles[variant]]}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
      {helper ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 4,
    ...shadow.lg
  },
  blue: { borderBottomColor: colors.blue },
  green: { borderBottomColor: colors.green },
  red: { borderBottomColor: colors.red },
  accent: { borderBottomColor: colors.accent },
  label: { color: colors.muted, fontSize: 12, fontFamily: font.semibold },
  value: { color: colors.dark, fontSize: 20, fontFamily: font.bold, marginTop: 8 },
  helper: { color: colors.blue, fontSize: 12, marginTop: 6, fontFamily: font.medium }
});

export default StatCard;
