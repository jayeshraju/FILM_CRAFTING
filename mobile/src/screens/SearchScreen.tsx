import React, { useState, useEffect } from 'react';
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
import { UserService, AuthService } from '../services';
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
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [followMap, setFollowMap] = useState<Record<string, boolean>>({});
  const [followLoading, setFollowLoading] = useState<Record<string, boolean>>({});

  // Get current user ID on mount
  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        const response = await AuthService.getMe();
        setCurrentUserId(response.data.data._id || response.data._id);
      } catch (error) {
        console.error('Error loading current user:', error);
      }
    };
    loadCurrentUser();
  }, []);

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (text.trim() === '') {
      setResults([]);
      return;
    }

    try {
      const response = await UserService.searchUsers(text, selectedRole);
      const allUsers = response.data.data || response.data;
      // Filter out current user from results
      const filteredUsers = (Array.isArray(allUsers) ? allUsers : []).filter(
        (u: User) => u._id !== currentUserId
      );
      setResults(filteredUsers);
      
      // Initialize follow map for new results
      const newFollowMap: Record<string, boolean> = {};
      filteredUsers.forEach((u: User) => {
        newFollowMap[u._id] = followMap[u._id] || false;
      });
      setFollowMap(newFollowMap);
    } catch (error) {
      console.error('Error searching users:', error);
    }
  };

  const handleToggleFollow = async (userId: string) => {
    setFollowLoading(l => ({ ...l, [userId]: true }));
    try {
      if (followMap[userId]) {
        await UserService.unfollowUser(userId);
        setFollowMap(m => ({ ...m, [userId]: false }));
      } else {
        await UserService.followUser(userId);
        setFollowMap(m => ({ ...m, [userId]: true }));
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
    }
    setFollowLoading(l => ({ ...l, [userId]: false }));
  };

  const roles = [
    'director',
    'producer',
    'cinematographer',
    'editor',
    'screenwriter',
    'actor',
  ];

  const renderUserItem = ({ item }: { item: User }) => {
    const isFollowing = followMap[item._id];
    const isLoading = followLoading[item._id];
    
    return (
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
        <TouchableOpacity
          style={[styles.followButton, isFollowing && styles.followButtonActive]}
          onPress={() => handleToggleFollow(item._id)}
          disabled={isLoading}
        >
          <MaterialIcons 
            name={isFollowing ? 'check' : 'add'} 
            size={20} 
            color="#fff" 
          />
        </TouchableOpacity>
      </View>
    );
  };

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
  followButtonActive: {
    backgroundColor: '#4CAF50',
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
