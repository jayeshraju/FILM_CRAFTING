import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { NotificationService, ProjectService } from '../services';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface Notification {
  _id: string;
  type: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  actor?: { _id: string; firstName: string; lastName: string };
  relatedId?: string;
}

const typeIcon: Record<string, string> = {
  follow: '👤',
  like: '❤️',
  comment: '💬',
  project_invite: '🎬',
  message: '✉️',
  task_assigned: '✅',
  collaboration_request: '🤝',
  collaboration_denied: '❌',
  post: '📝',
};

const typeLabel: Record<string, string> = {
  follow: 'New follower',
  like: 'Post liked',
  comment: 'New comment',
  project_invite: 'Project invite',
  message: 'New message',
  task_assigned: 'Task assigned',
  collaboration_request: 'Collaboration request',
  collaboration_denied: 'Request declined',
  post: 'New post',
};

function timeAgo(d: string): string {
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionDone, setActionDone] = useState<Record<string, 'accepted' | 'denied'>>({});
  const [actionLoading, setActionLoading] = useState<Record<string, string | null>>({});

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const response = await NotificationService.getNotifications();
      const data = response.data?.data || response.data || [];
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (notif: Notification) => {
    const actorId = notif.actor?._id;
    if (!notif.relatedId || !actorId) return;
    setActionLoading(prev => ({ ...prev, [notif._id]: 'accepting' }));
    try {
      await ProjectService.approveMember(notif.relatedId, actorId);
      try { await NotificationService.markAsRead(notif._id); } catch {}
      setActionDone(prev => ({ ...prev, [notif._id]: 'accepted' }));
      setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to accept');
    } finally {
      setActionLoading(prev => ({ ...prev, [notif._id]: null }));
    }
  };

  const handleDeny = async (notif: Notification) => {
    const actorId = notif.actor?._id;
    if (!notif.relatedId || !actorId) return;
    setActionLoading(prev => ({ ...prev, [notif._id]: 'denying' }));
    try {
      await ProjectService.denyMember(notif.relatedId, actorId);
      try { await NotificationService.markAsRead(notif._id); } catch {}
      setActionDone(prev => ({ ...prev, [notif._id]: 'denied' }));
      setNotifications(ns => ns.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.error || 'Failed to deny');
    } finally {
      setActionLoading(prev => ({ ...prev, [notif._id]: null }));
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => {
    const isCollabRequest = item.type === 'collaboration_request';
    return (
      <View style={[styles.notifCard, !item.isRead && styles.unread]}>
        <View style={styles.notifRow}>
          <Text style={styles.icon}>{typeIcon[item.type] || '🔔'}</Text>
          <View style={styles.notifContent}>
            <Text style={styles.notifText}>
              {item.actor && (
                <Text style={styles.actorName}>
                  {item.actor.firstName} {item.actor.lastName}{' '}
                </Text>
              )}
              {item.content}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.typeLabel}>{typeLabel[item.type] || item.type}</Text>
              <Text style={styles.separator}>·</Text>
              <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
            </View>

            {/* Accept/Deny for collaboration requests */}
            {isCollabRequest && (
              <View style={styles.actionRow}>
                {actionDone[item._id] === 'accepted' ? (
                  <View style={styles.resultBadgeGreen}>
                    <Text style={styles.resultText}>✓ Accepted</Text>
                  </View>
                ) : actionDone[item._id] === 'denied' ? (
                  <View style={styles.resultBadgeRed}>
                    <Text style={styles.resultTextRed}>✕ Denied</Text>
                  </View>
                ) : (
                  <>
                    <TouchableOpacity
                      onPress={() => handleAccept(item)}
                      disabled={!!actionLoading[item._id]}
                      style={styles.acceptBtn}
                    >
                      <Text style={styles.btnText}>
                        {actionLoading[item._id] === 'accepting' ? '…' : '✓ Accept'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeny(item)}
                      disabled={!!actionLoading[item._id]}
                      style={styles.denyBtn}
                    >
                      <Text style={styles.btnText}>
                        {actionLoading[item._id] === 'denying' ? '…' : '✕ Deny'}
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            )}
          </View>
          {!item.isRead && <View style={styles.unreadDot} />}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
      </View>
      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={item => item._id}
        refreshing={loading}
        onRefresh={loadNotifications}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        }
        contentContainerStyle={styles.list}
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
  list: {
    padding: 12,
  },
  notifCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  unread: {
    borderLeftWidth: 3,
    borderLeftColor: '#e94560',
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  icon: {
    fontSize: 22,
    marginTop: 2,
  },
  notifContent: {
    flex: 1,
  },
  notifText: {
    color: '#ddd',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  actorName: {
    fontWeight: '700',
    color: '#fff',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeLabel: {
    color: '#888',
    fontSize: 11,
    fontWeight: '600',
  },
  separator: {
    color: '#555',
    fontSize: 11,
  },
  time: {
    color: '#888',
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  acceptBtn: {
    backgroundColor: '#22c55e',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  denyBtn: {
    backgroundColor: '#ef4444',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  resultBadgeGreen: {
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  resultBadgeRed: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 14,
  },
  resultText: {
    color: '#22c55e',
    fontWeight: '600',
    fontSize: 13,
  },
  resultTextRed: {
    color: '#ef4444',
    fontWeight: '600',
    fontSize: 13,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e94560',
    marginTop: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
  },
});

export default NotificationsPage;
