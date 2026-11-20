import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import PrimaryButton from '../components/PrimaryButton';
import { api, safeRequest } from '../lib/api';
import { colors, spacing, radius, shadow, font } from '../theme';

const NewsScreen = () => {
  const [activeTab, setActiveTab] = useState('announcements');
  const [announcements, setAnnouncements] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAnnouncements = async () => {
    const { data, error: loadError } = await safeRequest(() => api.get('/announcements/feed'));
    if (data) {
      const list = Array.isArray(data) ? data : data.items || [];
      setAnnouncements(list);
    } else if (loadError) {
      setError(loadError);
    }
  };

  const loadTickets = async () => {
    const { data, error: loadError } = await safeRequest(() => api.get('/tickets'));
    if (data) {
      const list = Array.isArray(data) ? data : data.items || [];
      setTickets(list);
    } else if (loadError) {
      setError(loadError);
    }
  };

  useEffect(() => {
    loadAnnouncements();
    loadTickets();
  }, []);

  const formatAudience = (audience) => {
    if (!audience) return 'All students';
    if (typeof audience === 'string') return audience;
    return audience.label || audience.group || audience.type || 'All students';
  };

  const formatDate = (value) => {
    if (!value) return 'Just now';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Just now';
    return date.toDateString();
  };

  const markRead = async (id) => {
    await safeRequest(() => api.post(`/announcements/${id}/read`));
  };

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) {
      setError('Subject and message are required');
      return;
    }
    setError('');
    const { error: createError } = await safeRequest(() =>
      api.post('/tickets', {
        subject: subject.trim(),
        message: message.trim(),
        category: 'Request'
      })
    );
    if (createError) {
      setError(createError);
      return;
    }
    setSubject('');
    setMessage('');
    loadTickets();
  };

  const statusStyle = (status) => {
    const normalized = (status || '').toLowerCase();
    if (normalized.includes('resolved') || normalized.includes('closed')) {
      return styles.statusSuccess;
    }
    if (normalized.includes('progress')) {
      return styles.statusWarning;
    }
    return styles.statusOpen;
  };

  return (
    <ScreenLayout title="News" subtitle="Announcements and requests">
      <View style={styles.segment}>
        {['announcements', 'requests'].map((key) => (
          <TouchableOpacity
            key={key}
            style={[styles.segmentItem, activeTab === key && styles.segmentActive]}
            onPress={() => setActiveTab(key)}
          >
            <Text style={[styles.segmentLabel, activeTab === key && styles.segmentLabelActive]}>
              {key === 'announcements' ? 'Announcements' : 'Requests'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {activeTab === 'announcements' ? (
        <View style={styles.list}>
          {announcements.map((item) => (
            <TouchableOpacity
              key={item.id || item._id}
              style={styles.announcementCard}
              onPress={() => markRead(item.id || item._id)}
            >
              <View style={styles.announcementBar} />
              <Text style={styles.announcementTitle}>{item.title || 'Announcement'}</Text>
              <Text style={styles.announcementSummary}>{item.summary || item.message || ''}</Text>
              <View style={styles.announcementMeta}>
                <Text style={styles.metaPill}>{formatAudience(item.audience)}</Text>
                <Text style={styles.metaPillMuted}>{formatDate(item.createdAt)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.list}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Submit a request</Text>
            <TextInput
              style={styles.input}
              placeholder="Subject"
              value={subject}
              onChangeText={setSubject}
            />
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="Describe the issue"
              value={message}
              onChangeText={setMessage}
              multiline
            />
            <PrimaryButton label="Submit ticket" onPress={handleSubmit} />
          </View>

          {tickets.map((ticket) => (
            <View key={ticket.id || ticket._id} style={styles.ticketCard}>
              <View style={styles.ticketHead}>
                <Text style={styles.ticketTitle}>{ticket.subject}</Text>
                <Text style={[styles.statusBadge, statusStyle(ticket.status)]}>
                  {(ticket.status || 'Open').toUpperCase()}
                </Text>
              </View>
              <Text style={styles.ticketMeta}>{ticket.assignedTo || 'Pending'} • {ticket.category || 'Request'}</Text>
              <Text style={styles.ticketMessage}>{ticket.message}</Text>
            </View>
          ))}
        </View>
      )}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
    marginBottom: spacing.md,
    ...shadow.sm
  },
  segmentItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm
  },
  segmentActive: {
    backgroundColor: colors.lightBlue
  },
  segmentLabel: { color: colors.muted, fontSize: 12, fontFamily: font.semibold },
  segmentLabelActive: { color: colors.dark },
  list: { gap: spacing.sm },
  announcementCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadow.sm
  },
  announcementBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: radius.lg,
    borderBottomLeftRadius: radius.lg,
    backgroundColor: colors.blue
  },
  announcementTitle: { fontSize: 15, color: colors.dark, fontFamily: font.bold },
  announcementSummary: { fontSize: 12, color: colors.muted, marginTop: spacing.xs, fontFamily: font.medium },
  announcementMeta: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  metaPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 2,
    color: colors.blue,
    fontSize: 11,
    fontFamily: font.semibold
  },
  metaPillMuted: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 2,
    color: colors.muted,
    fontSize: 11,
    fontFamily: font.medium
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadow.md
  },
  cardTitle: { fontSize: 15, color: colors.dark, fontFamily: font.bold, marginBottom: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm
  },
  textarea: { height: 90, textAlignVertical: 'top' },
  ticketCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    ...shadow.sm
  },
  ticketHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketTitle: { fontSize: 14, color: colors.dark, fontFamily: font.bold },
  ticketMeta: { fontSize: 11, color: colors.muted, marginTop: spacing.xs, fontFamily: font.medium },
  ticketMessage: { fontSize: 12, color: colors.text, marginTop: spacing.sm, fontFamily: font.medium },
  statusBadge: {
    backgroundColor: 'rgba(56,139,255,0.1)',
    color: colors.blue,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 10,
    fontFamily: font.bold
  },
  statusOpen: { backgroundColor: 'rgba(231,135,25,0.1)', color: colors.accent },
  statusWarning: { backgroundColor: 'rgba(245,158,11,0.12)', color: colors.warning },
  statusSuccess: { backgroundColor: 'rgba(40,167,69,0.12)', color: colors.green },
  error: { color: colors.red, marginBottom: spacing.sm, fontFamily: font.medium }
});

export default NewsScreen;
