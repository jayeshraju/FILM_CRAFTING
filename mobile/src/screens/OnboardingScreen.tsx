import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Button,
  Alert,
} from 'react-native';

const OnboardingScreen = ({ navigation }: any) => {
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  const roles = [
    { id: 'director', label: 'Director' },
    { id: 'producer', label: 'Producer' },
    { id: 'cinematographer', label: 'Cinematographer' },
    { id: 'editor', label: 'Editor' },
    { id: 'screenwriter', label: 'Screenwriter' },
    { id: 'actor', label: 'Actor' },
    { id: 'sound_designer', label: 'Sound Designer' },
    { id: 'colorist', label: 'Colorist' },
    { id: 'vfx_artist', label: 'VFX Artist' },
  ];

  const toggleRole = (roleId: string) => {
    setSelectedRoles(prev =>
      prev.includes(roleId)
        ? prev.filter(r => r !== roleId)
        : [...prev, roleId]
    );
  };

  const handleContinue = () => {
    if (selectedRoles.length === 0) {
      Alert.alert('Please select at least one role');
      return;
    }
    navigation.navigate('FeedList');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>What's Your Role?</Text>
        <Text style={styles.subtitle}>Select one or more roles that describe you</Text>

        <View style={styles.rolesGrid}>
          {roles.map(role => (
            <TouchableOpacity
              key={role.id}
              style={[
                styles.roleButton,
                selectedRoles.includes(role.id) && styles.roleButtonActive,
              ]}
              onPress={() => toggleRole(role.id)}
            >
              <Text
                style={[
                  styles.roleText,
                  selectedRoles.includes(role.id) && styles.roleTextActive,
                ]}
              >
                {role.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.button} onPress={handleContinue}>
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#999',
    marginBottom: 30,
    textAlign: 'center',
  },
  rolesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  roleButton: {
    width: '48%',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#333',
    marginBottom: 12,
    alignItems: 'center',
  },
  roleButtonActive: {
    borderColor: '#FF6B6B',
    backgroundColor: '#FF6B6B20',
  },
  roleText: {
    color: '#999',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  roleTextActive: {
    color: '#FF6B6B',
  },
  button: {
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default OnboardingScreen;
