import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { MaterialIcons, FontAwesome } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colleges, getRoleDisplayNameFromUser } from '../utils/lookup';
import { colors, spacing, radius, shadow, font } from '../theme';

const HeaderBar = () => {
  const { user } = useAuth();
  const [notifCount] = useState(0);

  const collegeInfo = useMemo(() => {
    if (!user?.collegeId) return colleges.foso_college;
    const normalized = user.collegeId === 'foso' ? 'foso_college' : user.collegeId;
    return colleges[normalized] || colleges.foso_college;
  }, [user?.collegeId]);

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Text style={styles.logoText}>H</Text>
          <Image source={require('../../assets/howfar-logo-nobg.png')} style={styles.logoImage} />
          <Text style={styles.logoText}>wfar</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.iconButton}>
            <MaterialIcons name="notifications-none" size={20} color={colors.dark} />
            {notifCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{notifCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.profileButton}>
            <FontAwesome name="user-circle" size={20} color={colors.dark} />
            <Text style={styles.profileEmail} numberOfLines={1}>
              {user?.email || 'user@example.com'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.middle}>
        <View style={styles.userCard}>
          <View style={styles.roleBadge}>
            <FontAwesome name="user" size={12} color={colors.blue} />
            <Text style={styles.roleText}>{getRoleDisplayNameFromUser(user)}</Text>
          </View>
          <View style={styles.collegeInfo}>
            <View style={styles.collegeLogo}>
              <Image source={collegeInfo.logo} style={styles.collegeImage} />
            </View>
            <Text style={styles.collegeName}>{collegeInfo.name}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoText: { fontSize: 20, fontFamily: font.bold, color: colors.dark },
  logoImage: { width: 16, height: 16, marginHorizontal: 2, marginBottom: -2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gray
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: colors.red,
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  badgeText: { color: colors.surface, fontSize: 9, fontFamily: font.bold },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.surface,
    maxWidth: 180
  },
  profileEmail: {
    fontSize: 11,
    color: colors.dark,
    fontFamily: font.semibold
  },
  middle: {
    marginTop: spacing.sm
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.gray,
    borderRadius: radius.lg,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  roleText: { fontSize: 11, color: colors.dark, fontFamily: font.semibold },
  collegeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flex: 1
  },
  collegeLogo: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface
  },
  collegeImage: { width: 12, height: 12, resizeMode: 'contain' },
  collegeName: { fontSize: 11, color: colors.dark, fontFamily: font.semibold, flexShrink: 1 }
});

export default HeaderBar;
