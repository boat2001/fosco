import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, radius, shadow, font } from '../theme';

const FooterBar = () => {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) =>
    date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <View style={styles.footer}>
      <View style={styles.footerRow}>
        <View style={styles.appInfo}>
          <Image source={require('../../assets/howfar-logo-nobg.png')} style={styles.logo} />
          <Text style={styles.logoText}>Howfar</Text>
          <Text style={styles.version}>v1.0</Text>
        </View>
        <View style={styles.status}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>Online</Text>
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.meta}>
          {formatTime(currentTime)}
          {user?.collegeId ? ` • ${user.collegeId}` : ''}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn}>
            <MaterialIcons name="sync" size={16} color={colors.dark} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <FontAwesome name="bell" size={14} color={colors.dark} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <MaterialIcons name="help-outline" size={16} color={colors.dark} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  footer: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    ...shadow.sm
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  appInfo: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  logo: { width: 14, height: 14 },
  logoText: { fontSize: 12, fontFamily: font.semibold, color: colors.dark },
  version: {
    fontSize: 10,
    color: colors.muted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: colors.gray
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.green },
  statusText: { fontSize: 11, color: colors.dark, fontFamily: font.medium },
  meta: { fontSize: 11, color: colors.muted, fontFamily: font.medium },
  actions: { flexDirection: 'row', gap: spacing.xs },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gray
  }
});

export default FooterBar;
