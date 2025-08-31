import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Clipboard from '@react-native-clipboard/clipboard';
import Constants from 'expo-constants';

interface ConversionSettings {
  asciiMode: 'standard' | 'extended';
}

export default function TextToAscii() {
  const router = useRouter();
  const [inputText, setInputText] = useState('');
  const [asciiOutput, setAsciiOutput] = useState('');
  const [settings, setSettings] = useState<ConversionSettings>({ asciiMode: 'standard' });

  const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/settings`);
      if (response.ok) {
        const data = await response.json();
        setSettings({ asciiMode: data.ascii_mode });
      } else {
        console.error('Failed to load settings');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const convertTextToAscii = () => {
    if (!inputText.trim()) {
      Alert.alert('Input Required', 'Please enter some text to convert.');
      return;
    }

    const asciiValues = [];
    const maxValue = settings.asciiMode === 'standard' ? 127 : 255;

    for (let i = 0; i < inputText.length; i++) {
      const charCode = inputText.charCodeAt(i);
      
      if (charCode > maxValue) {
        Alert.alert(
          'Character Out of Range',
          `Character "${inputText[i]}" (ASCII ${charCode}) exceeds ${settings.asciiMode} ASCII range (0-${maxValue}). Switch to Extended ASCII mode or use different characters.`
        );
        return;
      }
      
      asciiValues.push(charCode);
    }

    const result = asciiValues.join(', ');
    setAsciiOutput(result);
  };

  const copyToClipboard = async () => {
    if (!asciiOutput) {
      Alert.alert('Nothing to Copy', 'Please convert some text first.');
      return;
    }

    try {
      Clipboard.setString(asciiOutput);
      Alert.alert('Copied!', 'ASCII values copied to clipboard.');
    } catch (error) {
      Alert.alert('Copy Failed', 'Unable to copy to clipboard.');
    }
  };

  const saveOperation = () => {
    if (!inputText.trim() || !asciiOutput) {
      Alert.alert('Nothing to Save', 'Please complete a conversion first.');
      return;
    }

    Alert.prompt(
      'Save Operation',
      'Enter a name for this operation (optional):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (name) => {
            try {
              const operation = {
                input: inputText,
                output: asciiOutput,
                type: 'text-to-ascii',
                custom_name: name || `Text: "${inputText.substring(0, 20)}${inputText.length > 20 ? '...' : ''}"`,
                ascii_mode: settings.asciiMode,
              };

              const response = await fetch(`${BACKEND_URL}/api/operations`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(operation),
              });

              if (response.ok) {
                Alert.alert('Saved!', 'Operation saved to history.');
              } else {
                Alert.alert('Save Failed', 'Unable to save operation.');
              }
            } catch (error) {
              console.error('Error saving operation:', error);
              Alert.alert('Save Failed', 'Unable to save operation.');
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const clearAll = () => {
    setInputText('');
    setAsciiOutput('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.title}>Text to ASCII</Text>
            <View style={styles.placeholder} />
          </View>

          {/* ASCII Mode Indicator */}
          <View style={styles.modeIndicator}>
            <Ionicons name="information-circle-outline" size={16} color="#666" />
            <Text style={styles.modeText}>
              Using {settings.asciiMode === 'standard' ? 'Standard' : 'Extended'} ASCII (0-{settings.asciiMode === 'standard' ? '127' : '255'})
            </Text>
          </View>

          {/* Input Section */}
          <View style={styles.inputSection}>
            <Text style={styles.sectionTitle}>Input Text</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.textInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Enter text to convert to ASCII..."
                placeholderTextColor="#999"
                multiline
                textAlignVertical="top"
              />
              <View style={styles.inputStats}>
                <Text style={styles.statsText}>
                  {inputText.length} characters
                </Text>
              </View>
            </View>
          </View>

          {/* Output Section */}
          <View style={styles.outputSection}>
            <Text style={styles.sectionTitle}>ASCII Output</Text>
            <View style={styles.outputContainer}>
              <ScrollView style={styles.outputScroll} nestedScrollEnabled>
                <Text style={styles.outputText}>
                  {asciiOutput || 'ASCII values will appear here...'}
                </Text>
              </ScrollView>
              {asciiOutput && (
                <TouchableOpacity onPress={copyToClipboard} style={styles.copyButton}>
                  <Ionicons name="copy-outline" size={16} color="#4A90E2" />
                  <Text style={styles.copyButtonText}>Copy</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={convertTextToAscii} style={styles.convertButton}>
              <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
              <Text style={styles.convertButtonText}>Convert to ASCII</Text>
            </TouchableOpacity>

            <View style={styles.secondaryButtons}>
              <TouchableOpacity onPress={saveOperation} style={styles.saveButton}>
                <Ionicons name="bookmark-outline" size={18} color="#50C878" />
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={clearAll} style={styles.clearButton}>
                <Ionicons name="refresh-outline" size={18} color="#FF6B6B" />
                <Text style={styles.clearButtonText}>Clear</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  keyboardAvoid: {
    flex: 1,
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
  modeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 24,
  },
  modeText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  inputSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  textInput: {
    fontSize: 16,
    color: '#333',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  inputStats: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 8,
    marginTop: 8,
  },
  statsText: {
    fontSize: 12,
    color: '#999',
  },
  outputSection: {
    marginBottom: 32,
  },
  outputContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 120,
  },
  outputScroll: {
    maxHeight: 100,
  },
  outputText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  copyButtonText: {
    fontSize: 14,
    color: '#4A90E2',
    marginLeft: 4,
  },
  actionButtons: {
    paddingBottom: 32,
  },
  convertButton: {
    backgroundColor: '#4A90E2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  convertButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  saveButton: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#50C878',
    flex: 0.48,
  },
  saveButtonText: {
    color: '#50C878',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 6,
  },
  clearButton: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    flex: 0.48,
  },
  clearButtonText: {
    color: '#FF6B6B',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 6,
  },
});