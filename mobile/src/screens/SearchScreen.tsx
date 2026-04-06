import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  SafeAreaView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { UserService } from '../services';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  avatar: string;
  roles: string[];
}

const SearchScreen = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [selectedRole, setSelectedRole] = useState('');

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (text.trim() === '') {
      setResults([]);
      return;
    }

    try {
      const response = await UserService.searchUsers(text, selectedRole);
      setResults(response.data.data);
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const roles = [
    'director',
    'producer',
    'cinematographer',
    'editor',
    'screenwriter',
    'actor',
  ];

  const renderUserItem = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <Image
        source={{ uri: item.avatar || 'https://via.placeholder.com/50' }}
        style={styles.userAvatar}
      />
      <View style={styles.userInfo}>
        <Text style={styles.userName}>
          {item.firstName} {item.lastName}
        </Text>
        <View style={styles.roles}>
          {item.roles.slice(0, 2).map((role: string, idx: number) => (
            <Text key={idx} style={styles.roleTag}>
              {role}
            </Text>
          ))}
        </View>
      </View>
      <TouchableOpacity style={styles.followButton}>
        <MaterialIcons name="add" size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <MaterialIcons name="search" size={24} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search filmmakers..."
          placeholderTextColor="#999"
          value={query}
          onChangeText={handleSearch}
        />
      </View>

      <View style={styles.filters}>
        <FlatList
          data={roles}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterButton,
                selectedRole === item && styles.filterButtonActive,
              ]}
              onPress={() => setSelectedRole(selectedRole === item ? '' : item)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedRole === item && styles.filterTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
          keyExtractor={item => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        />
      </View>

      <FlatList
        data={results}
        renderItem={renderUserItem}
        keyExtractor={item => item._id}
        style={styles.resultsList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {query ? 'No results found' : 'Search for filmmakers to get started'}
            </Text>
          </View>
        }
      />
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
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },
  filters: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  filterList: {
    paddingHorizontal: 12,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginHorizontal: 4,
  },
  filterButtonActive: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  filterText: {
    color: '#999',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  filterTextActive: {
    color: '#fff',
  },
  resultsList: {
    flex: 1,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  roles: {
    flexDirection: 'row',
  },
  roleTag: {
    color: '#FF6B6B',
    fontSize: 10,
    marginRight: 8,
    textTransform: 'capitalize',
  },
  followButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 24,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default SearchScreen;
