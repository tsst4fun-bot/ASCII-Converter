import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';

interface AppSettings {
  asciiMode: 'standard' | 'extended';
}

export default function Settings() {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettings>({ asciiMode: 'standard' });
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/settings`);
      if (response.ok) {
        const data = await response.json();
        setSettings({ asciiMode: data.ascii_mode });
      } else {
        console.error('Failed to load settings');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      Alert.alert('Error', 'Unable to load settings. Using defaults.');
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (newSettings: AppSettings) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ascii_mode: newSettings.asciiMode }),
      });

      if (response.ok) {
        setSettings(newSettings);
        Alert.alert('Settings Updated', 'Your preferences have been saved.');
      } else {
        Alert.alert('Error', 'Failed to save settings.');
      }
    } catch (error) {
      console.error('Error updating settings:', error);
      Alert.alert('Error', 'Unable to save settings.');
    }
  };

  const toggleAsciiMode = () => {
    const newMode = settings.asciiMode === 'standard' ? 'extended' : 'standard';
    updateSettings({ ...settings, asciiMode: newMode });
  };

  const clearAllHistory = () => {
    Alert.alert(
      'Clear All History',
      'Are you sure you want to delete all saved operations? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${BACKEND_URL}/api/operations`, {
                method: 'DELETE',
              });

              if (response.ok) {
                Alert.alert('History Cleared', 'All operations have been deleted.');
              } else {
                Alert.alert('Error', 'Failed to clear history.');
              }
            } catch (error) {
              console.error('Error clearing history:', error);
              Alert.alert('Error', 'Unable to clear history.');
            }
          },
        },
      ]
    );
  };

  const showAbout = () => {
    Alert.alert(
      'About ASCII Converter',
      'Professional ASCII conversion tool\n\nVersion: 1.0.0\n\nFeatures:\n• Text to ASCII conversion\n• ASCII to Text conversion\n• Operation history management\n• Standard & Extended ASCII support\n• Copy to clipboard functionality',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
          <View style={styles.placeholder} />
        </View>

        {/* ASCII Mode Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ASCII Mode</Text>
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Extended ASCII Mode</Text>
              <Text style={styles.settingDescription}>
                {settings.asciiMode === 'extended' 
                  ? 'Using Extended ASCII (0-255) - includes special characters'
                  : 'Using Standard ASCII (0-127) - basic printable characters only'
                }
              </Text>
            </View>
            <Switch
              value={settings.asciiMode === 'extended'}
              onValueChange={toggleAsciiMode}
              trackColor={{ false: '#D1D5DB', true: '#4A90E2' }}
              thumbColor={settings.asciiMode === 'extended' ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>
        </View>

        {/* Data Management Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Management</Text>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={() => router.push('/history')}
          >
            <View style={styles.actionInfo}>
              <Ionicons name="time-outline" size={24} color="#4A90E2" />
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>View History</Text>
                <Text style={styles.actionDescription}>Manage saved operations</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionItem, styles.dangerAction]}
            onPress={clearAllHistory}
          >
            <View style={styles.actionInfo}>
              <Ionicons name="trash-outline" size={24} color="#FF6B6B" />
              <View style={styles.actionText}>
                <Text style={[styles.actionLabel, styles.dangerText]}>Clear All History</Text>
                <Text style={styles.actionDescription}>Delete all saved operations</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* App Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Information</Text>
          
          <TouchableOpacity 
            style={styles.actionItem}
            onPress={showAbout}
          >
            <View style={styles.actionInfo}>
              <Ionicons name="information-circle-outline" size={24} color="#9B59B6" />
              <View style={styles.actionText}>
                <Text style={styles.actionLabel}>About</Text>
                <Text style={styles.actionDescription}>App version and features</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>

        {/* ASCII Reference */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ASCII Reference</Text>
          <View style={styles.referenceCard}>
            <Text style={styles.referenceTitle}>Character Ranges</Text>
            <View style={styles.referenceItem}>
              <Text style={styles.referenceRange}>0-31:</Text>
              <Text style={styles.referenceDesc}>Control characters</Text>
            </View>
            <View style={styles.referenceItem}>
              <Text style={styles.referenceRange}>32-126:</Text>
              <Text style={styles.referenceDesc}>Printable characters</Text>
            </View>
            <View style={styles.referenceItem}>
              <Text style={styles.referenceRange}>127:</Text>
              <Text style={styles.referenceDesc}>DEL character</Text>
            </View>
            <View style={styles.referenceItem}>
              <Text style={styles.referenceRange}>128-255:</Text>
              <Text style={styles.referenceDesc}>Extended ASCII (when enabled)</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingTop: 40,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  settingItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  actionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dangerAction: {
    borderLeftWidth: 3,
    borderLeftColor: '#FF6B6B',
  },
  actionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionText: {
    marginLeft: 16,
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  dangerText: {
    color: '#FF6B6B',
  },
  actionDescription: {
    fontSize: 14,
    color: '#666',
  },
  referenceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  referenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  referenceItem: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  referenceRange: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4A90E2',
    width: 60,
  },
  referenceDesc: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
});