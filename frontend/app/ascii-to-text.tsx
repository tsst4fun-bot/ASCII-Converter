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

export default function AsciiToText() {
  const router = useRouter();
  const [inputAscii, setInputAscii] = useState('');
  const [textOutput, setTextOutput] = useState('');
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

  const convertAsciiToText = () => {
    if (!inputAscii.trim()) {
      Alert.alert('Input Required', 'Please enter ASCII values to convert.');
      return;
    }

    try {
      // Parse comma-separated ASCII values
      const asciiValues = inputAscii
        .split(',')
        .map(val => val.trim())
        .filter(val => val !== '');

      if (asciiValues.length === 0) {
        Alert.alert('Invalid Input', 'Please enter valid ASCII values separated by commas.');
        return;
      }

      const maxValue = settings.asciiMode === 'standard' ? 127 : 255;
      const textChars = [];

      for (const asciiStr of asciiValues) {
        const asciiValue = parseInt(asciiStr, 10);

        if (isNaN(asciiValue)) {
          Alert.alert('Invalid Input', `"${asciiStr}" is not a valid number.`);
          return;
        }

        if (asciiValue < 0 || asciiValue > maxValue) {
          Alert.alert(
            'Value Out of Range',
            `ASCII value ${asciiValue} is outside the ${settings.asciiMode} ASCII range (0-${maxValue}). Switch to Extended ASCII mode or use values within range.`
          );
          return;
        }

        textChars.push(String.fromCharCode(asciiValue));
      }

      const result = textChars.join('');
      setTextOutput(result);
    } catch (error) {
      Alert.alert('Conversion Error', 'Unable to convert ASCII values. Please check your input format.');
    }
  };

  const copyToClipboard = async () => {
    if (!textOutput) {
      Alert.alert('Nothing to Copy', 'Please convert some ASCII values first.');
      return;
    }

    try {
      Clipboard.setString(textOutput);
      Alert.alert('Copied!', 'Text copied to clipboard.');
    } catch (error) {
      Alert.alert('Copy Failed', 'Unable to copy to clipboard.');
    }
  };

  const saveOperation = () => {
    if (!inputAscii.trim() || !textOutput) {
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
                input: inputAscii,
                output: textOutput,
                type: 'ascii-to-text',
                custom_name: name || `ASCII: ${inputAscii.substring(0, 20)}${inputAscii.length > 20 ? '...' : ''}`,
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
    setInputAscii('');
    setTextOutput('');
  };

  const insertExample = () => {
    const example = settings.asciiMode === 'standard' 
      ? '72, 101, 108, 108, 111' // "Hello"
      : '72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100, 33'; // "Hello World!"
    setInputAscii(example);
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
            <Text style={styles.title}>ASCII to Text</Text>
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
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>ASCII Values (comma-separated)</Text>
              <TouchableOpacity onPress={insertExample} style={styles.exampleButton}>
                <Text style={styles.exampleButtonText}>Example</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.textInput}
                value={inputAscii}
                onChangeText={setInputAscii}
                placeholder="Enter ASCII values separated by commas (e.g., 72, 101, 108, 108, 111)"
                placeholderTextColor="#999"
                multiline
                textAlignVertical="top"
                keyboardType="numeric"
              />
              <View style={styles.inputStats}>
                <Text style={styles.statsText}>
                  {inputAscii.split(',').filter(v => v.trim()).length} values
                </Text>
              </View>
            </View>
          </View>

          {/* Output Section */}
          <View style={styles.outputSection}>
            <Text style={styles.sectionTitle}>Text Output</Text>
            <View style={styles.outputContainer}>
              <ScrollView style={styles.outputScroll} nestedScrollEnabled>
                <Text style={styles.outputText}>
                  {textOutput || 'Converted text will appear here...'}
                </Text>
              </ScrollView>
              {textOutput && (
                <TouchableOpacity onPress={copyToClipboard} style={styles.copyButton}>
                  <Ionicons name="copy-outline" size={16} color="#50C878" />
                  <Text style={styles.copyButtonText}>Copy</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={convertAsciiToText} style={styles.convertButton}>
              <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
              <Text style={styles.convertButtonText}>Convert to Text</Text>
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
    backgroundColor: '#E8F5E8',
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  exampleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
  },
  exampleButtonText: {
    fontSize: 14,
    color: '#666',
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
    color: '#50C878',
    marginLeft: 4,
  },
  actionButtons: {
    paddingBottom: 32,
  },
  convertButton: {
    backgroundColor: '#50C878',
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