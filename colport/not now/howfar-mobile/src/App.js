import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, TextInput } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFonts, Quicksand_400Regular, Quicksand_500Medium, Quicksand_600SemiBold, Quicksand_700Bold } from '@expo-google-fonts/quicksand';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardScreen from './screens/DashboardScreen';
import FeesScreen from './screens/FeesScreen';
import NewsScreen from './screens/NewsScreen';
import ChatScreen from './screens/ChatScreen';
import ProfileScreen from './screens/ProfileScreen';
import LoginScreen from './screens/LoginScreen';
import { colors, radius, shadow, font } from './theme';

const tabs = [
  { key: 'dashboard', label: 'Home' },
  { key: 'fees', label: 'Fees' },
  { key: 'news', label: 'News' },
  { key: 'chat', label: 'Chat' },
  { key: 'profile', label: 'Profile' }
];

const TabBar = ({ activeTab, onChange }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {tabs.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabItem, active && styles.tabItemActive]}
            onPress={() => onChange(tab.key)}
          >
            <View style={[styles.tabIndicator, active && styles.tabIndicatorActive]} />
            <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const ScreenRouter = () => {
  const { user, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (isLoading) {
    return <View style={styles.loading}><Text>Loading...</Text></View>;
  }

  if (!user) {
    return <LoginScreen />;
  }

  const renderScreen = () => {
    switch (activeTab) {
      case 'fees':
        return <FeesScreen />;
      case 'news':
        return <NewsScreen />;
      case 'chat':
        return <ChatScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'dashboard':
      default:
        return <DashboardScreen onNavigate={setActiveTab} />;
    }
  };

  return (
    <View style={styles.app}>
      <View style={styles.body}>{renderScreen()}</View>
      <TabBar activeTab={activeTab} onChange={setActiveTab} />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Quicksand_400Regular,
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <Text>Loading...</Text>
      </View>
    );
  }

  Text.defaultProps = Text.defaultProps || {};
  Text.defaultProps.style = [Text.defaultProps.style, { fontFamily: font.medium, color: colors.text }];

  TextInput.defaultProps = TextInput.defaultProps || {};
  TextInput.defaultProps.style = [TextInput.defaultProps.style, { fontFamily: font.medium, color: colors.text }];

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <ScreenRouter />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: colors.gray },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadow.lg
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: radius.md
  },
  tabItemActive: {
    backgroundColor: colors.lightBlue
  },
  tabIndicator: {
    width: 22,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'transparent',
    marginBottom: 6
  },
  tabIndicatorActive: { backgroundColor: colors.blue },
  tabLabel: { fontSize: 11, color: colors.muted, fontFamily: font.semibold },
  tabLabelActive: { color: colors.dark, fontFamily: font.bold },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.gray }
});
