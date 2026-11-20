import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import PrimaryButton from '../components/PrimaryButton';
import { api, safeRequest } from '../lib/api';
import { colors, spacing, radius, shadow, font } from '../theme';

const TicketsScreen = () => {
  const [tickets, setTickets] = useState([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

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
    loadTickets();
  }, []);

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

  return (
    <ScreenLayout title="Requests" subtitle="Submit complaints or support requests">
      <View style={styles.card}>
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
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <PrimaryButton label="Submit ticket" onPress={handleSubmit} />
      </View>

      {tickets.map((ticket) => (
        <View key={ticket.id || ticket._id} style={styles.ticketCard}>
          <Text style={styles.ticketTitle}>{ticket.subject}</Text>
          <Text style={styles.ticketMeta}>{ticket.status || 'Open'} • {ticket.assignedTo || 'Pending'}</Text>
          <Text style={styles.ticketMessage}>{ticket.message}</Text>
        </View>
      ))}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.md
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border
  },
  textarea: { height: 90, textAlignVertical: 'top' },
  error: { color: colors.red, marginBottom: spacing.sm, fontFamily: font.medium },
  ticketCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.sm
  },
  ticketTitle: { fontSize: 14, color: colors.dark, fontFamily: font.bold },
  ticketMeta: { fontSize: 11, color: colors.blue, marginTop: 4, fontFamily: font.semibold },
  ticketMessage: { fontSize: 12, color: colors.muted, marginTop: 6, fontFamily: font.medium }
});

export default TicketsScreen;
