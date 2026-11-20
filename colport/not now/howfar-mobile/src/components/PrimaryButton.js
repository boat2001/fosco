import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, radius, font } from '../theme';

const PrimaryButton = ({ label, onPress, variant = 'primary', disabled }) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'secondary' && styles.secondary,
        variant === 'accent' && styles.accent,
        variant === 'ghost' && styles.ghost,
        variant === 'danger' && styles.danger,
        disabled && styles.disabled
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
    >
      <Text
        style={[
          styles.label,
          variant === 'secondary' && styles.secondaryLabel,
          variant === 'ghost' && styles.ghostLabel
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.blue,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.blue
  },
  secondary: {
    backgroundColor: colors.surface,
    borderColor: colors.border
  },
  accent: {
    backgroundColor: colors.accent,
    borderColor: colors.accent
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: colors.border
  },
  danger: {
    backgroundColor: colors.red,
    borderColor: colors.red
  },
  disabled: {
    opacity: 0.6
  },
  label: {
    color: colors.surface,
    fontSize: 15,
    fontFamily: font.semibold
  },
  secondaryLabel: {
    color: colors.dark
  },
  ghostLabel: {
    color: colors.blue
  }
});

export default PrimaryButton;
