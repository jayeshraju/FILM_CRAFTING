import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { ProjectService } from '../services';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface Project {
  _id: string;
  title: string;
  description: string;
  status: string;
  genre: string[];
  creator: {
    firstName: string;
    lastName: string;
  };
}

const ProjectsScreen = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [collabProject, setCollabProject] = useState<Project | null>(null);
  const [collabRole, setCollabRole] = useState('');
  const [collabMsg, setCollabMsg] = useState('');
  const [collabSending, setCollabSending] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const response = await ProjectService.getProjects();
      setProjects(response.data.data);
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendCollabRequest = async () => {
    if (!collabProject || !collabRole || !collabMsg.trim()) {
      Alert.alert('Missing fields', 'Please fill in your role and message.');
      return;
    }
    setCollabSending(true);
    try {
      await ProjectService.requestCollaboration(collabProject._id, collabRole, collabMsg);
      Alert.alert('Sent!', 'Your collaboration request has been sent.');
      setCollabProject(null);
      setCollabRole('');
      setCollabMsg('');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to send request');
    } finally {
      setCollabSending(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planning':
        return '#FFB347';
      case 'preproduction':
        return '#87CEEB';
      case 'production':
        return '#98FB98';
      case 'postproduction':
        return '#DDA0DD';
      case 'completed':
        return '#90EE90';
      default:
        return '#999';
    }
  };

  const renderProject = ({ item }: { item: Project }) => (
    <TouchableOpacity style={styles.projectCard}>
      <View style={styles.projectHeader}>
        <View>
          <Text style={styles.projectTitle}>{item.title}</Text>
          <Text style={styles.creatorName}>
            {item.creator.firstName} {item.creator.lastName}
          </Text>
        </View>
        <View
          style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {item.description}
      </Text>

      {item.genre && item.genre.length > 0 && (
        <View style={styles.genres}>
          {item.genre.slice(0, 2).map((g: string, idx: number) => (
            <Text key={idx} style={styles.genreTag}>
              {g}
            </Text>
          ))}
        </View>
      )}

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.viewButton}>
          <Text style={styles.viewButtonText}>View Project</Text>
          <MaterialIcons name="arrow-forward" size={16} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.collabButton}
          onPress={() => setCollabProject(item)}
        >
          <Text style={styles.collabButtonText}>🤝 Collaborate</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Projects</Text>
        <TouchableOpacity style={styles.createButton}>
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={projects}
        renderItem={renderProject}
        keyExtractor={item => item._id}
        refreshing={loading}
        onRefresh={loadProjects}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No projects yet</Text>
          </View>
        }
        contentContainerStyle={styles.list}
      />

      {/* Collaboration Request Modal */}
      <Modal visible={!!collabProject} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Join: {collabProject?.title}
            </Text>
            <Text style={styles.modalSubtitle}>
              Send a collaboration request to the creator.
            </Text>

            <Text style={styles.fieldLabel}>Your Role</Text>
            <TextInput
              value={collabRole}
              onChangeText={setCollabRole}
              placeholder="e.g. Editor, Cinematographer..."
              placeholderTextColor="#555"
              style={styles.modalInput}
            />

            <Text style={styles.fieldLabel}>Message</Text>
            <TextInput
              value={collabMsg}
              onChangeText={setCollabMsg}
              placeholder="Tell them about yourself..."
              placeholderTextColor="#555"
              multiline
              numberOfLines={3}
              style={[styles.modalInput, { minHeight: 80, textAlignVertical: 'top' }]}
            />

            <TouchableOpacity
              onPress={sendCollabRequest}
              disabled={collabSending}
              style={[styles.sendButton, collabSending && { opacity: 0.6 }]}
            >
              <Text style={styles.sendButtonText}>
                {collabSending ? 'Sending…' : 'Send Request'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setCollabProject(null)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 24,
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 12,
  },
  projectCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  projectTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  creatorName: {
    color: '#999',
    fontSize: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#000',
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  description: {
    color: '#ccc',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  genres: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  genreTag: {
    color: '#FF6B6B',
    fontSize: 11,
    marginRight: 8,
    fontWeight: '500',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  viewButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
    marginRight: 6,
  },
  collabButton: {
    flex: 1,
    backgroundColor: '#0f3460',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e94560',
  },
  collabButtonText: {
    color: '#e94560',
    fontWeight: '600',
    fontSize: 13,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalSubtitle: {
    color: '#aaa',
    fontSize: 13,
    marginBottom: 16,
  },
  fieldLabel: {
    color: '#ccc',
    marginBottom: 6,
    fontSize: 14,
  },
  modalInput: {
    backgroundColor: '#0f3460',
    color: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    fontSize: 14,
  },
  sendButton: {
    backgroundColor: '#e94560',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  cancelButton: {
    padding: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#aaa',
    fontSize: 14,
  },
});

export default ProjectsScreen;
