import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import { api, safeRequest } from '../lib/api';
import { colors, spacing, radius, shadow, font } from '../theme';

const ChatScreen = () => {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadThreads = async () => {
      const { data } = await safeRequest(() => api.get('/chat/threads'));
      if (data) {
        const list = Array.isArray(data) ? data : data.items || [];
        setThreads(list);
        if (list.length > 0) setActive(list[0]);
      }
    };
    loadThreads();
  }, []);

  useEffect(() => {
    if (!active && threads.length) {
      setActive(threads[0]);
    }
  }, [active, threads]);

  const sendMessage = async () => {
    if (!message.trim() || !active) return;
    await safeRequest(() =>
      api.post(`/chat/threads/${active.id || active._id}/messages`, { text: message.trim() })
    );
    setMessage('');
  };

  return (
    <ScreenLayout title="Chat" subtitle="Chat with lecturers and classmates">
      <View style={styles.threadList}>
        {threads.map((thread) => (
          <TouchableOpacity
            key={thread.id || thread._id}
            style={[styles.threadItem, active?.id === thread.id && styles.threadActive]}
            onPress={() => setActive(thread)}
          >
            <Text style={styles.threadTitle}>{thread.name || 'Conversation'}</Text>
            <Text style={styles.threadMeta}>{thread.lastMessage?.text || thread.lastMessage || ''}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.messageBox}>
        <TextInput
          style={styles.input}
          placeholder="Type a message"
          value={message}
          onChangeText={setMessage}
        />
        <TouchableOpacity style={styles.sendButton} onPress={sendMessage}>
          <Text style={styles.sendLabel}>Send</Text>
        </TouchableOpacity>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  threadList: { marginBottom: spacing.md },
  threadItem: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  threadActive: { borderColor: colors.blue, borderLeftWidth: 3 },
  threadTitle: { fontSize: 14, color: colors.dark, fontFamily: font.semibold },
  threadMeta: { fontSize: 11, color: colors.muted, marginTop: 4, fontFamily: font.medium },
  messageBox: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border
  },
  sendButton: {
    backgroundColor: colors.blue,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    justifyContent: 'center'
  },
  sendLabel: { color: colors.surface, fontFamily: font.semibold }
});

export default ChatScreen;
