import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import Clipboard from '@react-native-clipboard/clipboard';
import Constants from 'expo-constants';

interface Operation {
  id: string;
  input: string;
  output: string;
  type: 'text-to-ascii' | 'ascii-to-text';
  custom_name: string;
  ascii_mode: 'standard' | 'extended';
  timestamp: string;
}

export default function History() {
  const router = useRouter();
  const [operations, setOperations] = useState<Operation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingOperation, setEditingOperation] = useState<Operation | null>(null);
  const [editInput, setEditInput] = useState('');
  const [editName, setEditName] = useState('');

  const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

  useFocusEffect(
    useCallback(() => {
      loadOperations();
    }, [])
  );

  const loadOperations = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/operations`);
      if (response.ok) {
        const data = await response.json();
        setOperations(data);
      } else {
        console.error('Failed to load operations');
        Alert.alert('Error', 'Unable to load operation history.');
      }
    } catch (error) {
      console.error('Error loading operations:', error);
      Alert.alert('Error', 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOperations();
    setRefreshing(false);
  };

  const deleteOperation = (operation: Operation) => {
    Alert.alert(
      'Delete Operation',
      `Are you sure you want to delete "${operation.custom_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${BACKEND_URL}/api/operations/${operation.id}`, {
                method: 'DELETE',
              });

              if (response.ok) {
                setOperations(prev => prev.filter(op => op.id !== operation.id));
              } else {
                Alert.alert('Error', 'Failed to delete operation.');
              }
            } catch (error) {
              console.error('Error deleting operation:', error);
              Alert.alert('Error', 'Unable to delete operation.');
            }
          },
        },
      ]
    );
  };

  const editOperation = (operation: Operation) => {
    setEditingOperation(operation);
    setEditInput(operation.input);
    setEditName(operation.custom_name);
    setEditModalVisible(true);
  };

  const saveEditedOperation = async () => {
    if (!editingOperation || !editInput.trim()) {
      Alert.alert('Invalid Input', 'Please enter valid input.');
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/operations/${editingOperation.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: editInput,
          custom_name: editName || editingOperation.custom_name,
        }),
      });

      if (response.ok) {
        const updatedOperation = await response.json();
        setOperations(prev => 
          prev.map(op => op.id === editingOperation.id ? updatedOperation : op)
        );
        setEditModalVisible(false);
        setEditingOperation(null);
        Alert.alert('Success', 'Operation updated successfully.');
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.detail || 'Failed to update operation.');
      }
    } catch (error) {
      console.error('Error updating operation:', error);
      Alert.alert('Error', 'Unable to update operation.');
    }
  };

  const copyToClipboard = async (text: string, type: 'input' | 'output') => {
    try {
      Clipboard.setString(text);
      Alert.alert('Copied!', `${type === 'input' ? 'Input' : 'Output'} copied to clipboard.`);
    } catch (error) {
      Alert.alert('Copy Failed', 'Unable to copy to clipboard.');
    }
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
                setOperations([]);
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

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getOperationIcon = (type: string) => {
    return type === 'text-to-ascii' ? 'text-outline' : 'code-outline';
  };

  const getOperationColor = (type: string) => {
    return type === 'text-to-ascii' ? '#4A90E2' : '#50C878';
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Operation History</Text>
          <TouchableOpacity onPress={clearAllHistory} style={styles.clearAllButton}>
            <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{operations.length}</Text>
            <Text style={styles.statLabel}>Total Operations</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {operations.filter(op => op.type === 'text-to-ascii').length}
            </Text>
            <Text style={styles.statLabel}>Text → ASCII</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {operations.filter(op => op.type === 'ascii-to-text').length}
            </Text>
            <Text style={styles.statLabel}>ASCII → Text</Text>
          </View>
        </View>

        {/* Operations List */}
        {operations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color="#CCC" />
            <Text style={styles.emptyTitle}>No Operations Yet</Text>
            <Text style={styles.emptyDescription}>
              Your conversion history will appear here after you save operations.
            </Text>
            <TouchableOpacity 
              style={styles.startButton}
              onPress={() => router.push('/text-to-ascii')}
            >
              <Text style={styles.startButtonText}>Start Converting</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.operationsList}>
            {operations.map((operation) => (
              <View key={operation.id} style={styles.operationCard}>
                <View style={styles.operationHeader}>
                  <View style={styles.operationInfo}>
                    <View style={[styles.typeIcon, { backgroundColor: getOperationColor(operation.type) + '20' }]}>
                      <Ionicons 
                        name={getOperationIcon(operation.type) as any} 
                        size={20} 
                        color={getOperationColor(operation.type)} 
                      />
                    </View>
                    <View style={styles.operationMeta}>
                      <Text style={styles.operationName}>{operation.custom_name}</Text>
                      <Text style={styles.operationDate}>{formatDate(operation.timestamp)}</Text>
                    </View>
                  </View>
                  <View style={styles.operationActions}>
                    <TouchableOpacity onPress={() => editOperation(operation)} style={styles.actionButton}>
                      <Ionicons name="create-outline" size={20} color="#4A90E2" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteOperation(operation)} style={styles.actionButton}>
                      <Ionicons name="trash-outline" size={20} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.operationContent}>
                  <View style={styles.dataSection}>
                    <Text style={styles.dataLabel}>Input:</Text>
                    <View style={styles.dataContainer}>
                      <Text style={styles.dataText} numberOfLines={2}>{operation.input}</Text>
                      <TouchableOpacity onPress={() => copyToClipboard(operation.input, 'input')}>
                        <Ionicons name="copy-outline" size={16} color="#666" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.dataSection}>
                    <Text style={styles.dataLabel}>Output:</Text>
                    <View style={styles.dataContainer}>
                      <Text style={styles.dataText} numberOfLines={2}>{operation.output}</Text>
                      <TouchableOpacity onPress={() => copyToClipboard(operation.output, 'output')}>
                        <Ionicons name="copy-outline" size={16} color="#666" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.operationFooter}>
                    <View style={styles.modeIndicator}>
                      <Text style={styles.modeText}>
                        {operation.ascii_mode === 'standard' ? 'Standard' : 'Extended'} ASCII
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
              <Text style={styles.modalCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Edit Operation</Text>
            <TouchableOpacity onPress={saveEditedOperation}>
              <Text style={styles.modalSave}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.editSection}>
              <Text style={styles.editLabel}>Custom Name</Text>
              <TextInput
                style={styles.editInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter custom name..."
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.editSection}>
              <Text style={styles.editLabel}>Input ({editingOperation?.type === 'text-to-ascii' ? 'Text' : 'ASCII Values'})</Text>
              <TextInput
                style={[styles.editInput, styles.multilineInput]}
                value={editInput}
                onChangeText={setEditInput}
                placeholder={editingOperation?.type === 'text-to-ascii' ? 'Enter text...' : 'Enter ASCII values (comma-separated)...'}
                placeholderTextColor="#999"
                multiline
                textAlignVertical="top"
              />
            </View>

            <View style={styles.editNote}>
              <Ionicons name="information-circle-outline" size={16} color="#666" />
              <Text style={styles.editNoteText}>
                The output will be automatically recalculated when you save the changes.
              </Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
  clearAllButton: {
    padding: 8,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 24,
  },
  startButton: {
    backgroundColor: '#4A90E2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 24,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  operationsList: {
    paddingBottom: 32,
  },
  operationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  operationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  operationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  operationMeta: {
    flex: 1,
  },
  operationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  operationDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  operationActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  operationContent: {
    padding: 16,
  },
  dataSection: {
    marginBottom: 16,
  },
  dataLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 6,
  },
  dataContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  dataText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    marginRight: 12,
  },
  operationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeIndicator: {
    backgroundColor: '#F0F8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeText: {
    fontSize: 12,
    color: '#4A90E2',
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
  },
  modalCancel: {
    fontSize: 16,
    color: '#FF6B6B',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalSave: {
    fontSize: 16,
    color: '#4A90E2',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  editSection: {
    marginBottom: 24,
  },
  editLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  editInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  editNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
  },
  editNoteText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
});