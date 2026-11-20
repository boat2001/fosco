import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import HeaderBar from './HeaderBar';
import FooterBar from './FooterBar';
import { colors, spacing, font } from '../theme';

const ScreenLayout = ({ title, subtitle, children, headerRight }) => {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <HeaderBar />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.pageHead}>
          <View style={styles.headerText}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </View>
        <View style={styles.body}>{children}</View>
        <FooterBar />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray },
  container: { paddingBottom: spacing.xl + 80 },
  pageHead: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    marginBottom: spacing.sm
  },
  headerText: { maxWidth: '85%' },
  title: { color: colors.dark, fontSize: 22, fontFamily: font.bold },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: spacing.xs, fontFamily: font.medium },
  headerRight: { position: 'absolute', right: spacing.lg, top: spacing.lg },
  body: { paddingHorizontal: spacing.lg }
});

export default ScreenLayout;
