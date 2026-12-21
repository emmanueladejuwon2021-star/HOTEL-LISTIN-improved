import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaintenanceStackParamList } from './types';
import { useAuthStore } from '../store/useAuthStore';
import {
  getArtisanQueue,
  resolveMaintenanceTicket,
  startMaintenanceTicket,
} from '../api/maintenanceService';
import { MaintenanceTicket } from '../types/maintenance';

const Stack = createNativeStackNavigator<MaintenanceStackParamList>();

type QueueFilter = 'ALL' | 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

const FILTER_OPTIONS: { key: QueueFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

const PRIORITY_COLORS: Record<string, { border: string; badgeBg: string; badgeText: string }> = {
  EMERGENCY: { border: '#BE123C', badgeBg: '#FFE4E6', badgeText: '#9F1239' },
  HIGH: { border: '#D97706', badgeBg: '#FEF3C7', badgeText: '#92400E' },
  MEDIUM: { border: '#2563EB', badgeBg: '#DBEAFE', badgeText: '#1E40AF' },
  LOW: { border: '#64748B', badgeBg: '#F1F5F9', badgeText: '#334155' },
};

/**
 * ArtisanQueueScreen Component.
 * Live database-backed work queue for university maintenance artisans.
 * Supports filtering by status, starting jobs, and resolving jobs with proof-of-fix photo URLs.
 */
const ArtisanQueueScreen: React.FC = () => {
  const { session, logoutUser } = useAuthStore();
  const artisanId = session?.user.id || 'artisan-unassigned';

  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [filter, setFilter] = useState<QueueFilter>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [proofPhotoUrl, setProofPhotoUrl] = useState<string>('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const loadQueue = useCallback(async (selectedFilter: QueueFilter, isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const rows = await getArtisanQueue(selectedFilter);
      setTickets(rows);
      setFeedback(null);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to load repair queue.' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadQueue(filter);
  }, [filter, loadQueue]);

  const handleStartJob = async (ticketId: string) => {
    setActionBusyId(ticketId);
    setFeedback(null);
    try {
      const updated = await startMaintenanceTicket(ticketId, artisanId);
      if (updated) {
        setFeedback({ type: 'success', text: `Job ${ticketId} marked as In Progress.` });
        await loadQueue(filter, true);
      } else {
        setFeedback({ type: 'error', text: 'Job could not be started (it may already be in progress).' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to start job.' });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResolveJob = async (ticketId: string) => {
    if (!proofPhotoUrl.trim()) {
      setFeedback({ type: 'error', text: 'Please enter a proof-of-fix photo URL before resolving.' });
      return;
    }
    setActionBusyId(ticketId);
    setFeedback(null);
    try {
      const updated = await resolveMaintenanceTicket(ticketId, artisanId, proofPhotoUrl);
      if (updated) {
        setFeedback({ type: 'success', text: `Job ${ticketId} resolved with proof of fix.` });
        setActiveTicketId(null);
        setProofPhotoUrl('');
        await loadQueue(filter, true);
      } else {
        setFeedback({ type: 'error', text: 'Job could not be resolved.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to resolve job.' });
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadQueue(filter, true)} />}
      >
        <View style={styles.headerCard}>
          <Text style={styles.headerTitle}>ARTISAN WORK QUEUE</Text>
          <Text style={styles.headerSubtitle}>
            Hostel Facility Maintenance & Defect Resolution Dispatch
          </Text>
          <Text style={styles.headerUser}>
            Artisan: {session?.user.fullName || 'Maintenance Staff'} ({session?.user.matricOrStaffNo || 'N/A'})
          </Text>
        </View>

        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(opt.key)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {feedback && (
          <View
            style={[
              styles.feedbackBanner,
              feedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                feedback.type === 'error' ? styles.feedbackErrorText : styles.feedbackSuccessText,
              ]}
            >
              {feedback.text}
            </Text>
          </View>
        )}

        {loading ? (
          <View style={styles.centeredBox}>
            <ActivityIndicator size="large" color="#D97706" />
            <Text style={styles.mutedText}>Loading repair tickets...</Text>
          </View>
        ) : tickets.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No Tickets Found</Text>
            <Text style={styles.mutedText}>
              There are currently no maintenance tickets matching the "{filter}" filter.
            </Text>
            <TouchableOpacity style={styles.refreshBtn} onPress={() => loadQueue(filter, true)}>
              <Text style={styles.refreshBtnText}>Refresh Queue</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.list}>
            {tickets.map((ticket) => {
              const pColor = PRIORITY_COLORS[ticket.priority] || PRIORITY_COLORS.LOW;
              const isResolving = activeTicketId === ticket.id;
              const isBusy = actionBusyId === ticket.id;

              return (
                <View key={ticket.id} style={[styles.ticketCard, { borderLeftColor: pColor.border }]}>
                  <View style={styles.ticketHeader}>
                    <Text style={styles.ticketLocation}>
                      {ticket.hostelId} — Room {ticket.roomNumber}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: pColor.badgeBg }]}>
                      <Text style={[styles.badgeText, { color: pColor.badgeText }]}>
                        {ticket.priority}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.ticketMeta}>
                    {ticket.category} • Status: {ticket.status} • SLA: {ticket.targetSla}
                  </Text>
                  <Text style={styles.ticketDescription}>{ticket.description}</Text>

                  {(ticket.status === 'OPEN' || ticket.status === 'ASSIGNED') && (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.startBtn, isBusy && styles.disabledBtn]}
                      disabled={isBusy}
                      onPress={() => handleStartJob(ticket.id)}
                    >
                      <Text style={styles.actionBtnText}>
                        {isBusy ? 'Starting...' : 'Start Job'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {ticket.status === 'IN_PROGRESS' && (
                    <View style={styles.resolveSection}>
                      {!isResolving ? (
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.resolveBtn]}
                          onPress={() => {
                            setActiveTicketId(ticket.id);
                            setProofPhotoUrl('');
                          }}
                        >
                          <Text style={styles.actionBtnText}>Upload Fix Proof & Resolve</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.proofForm}>
                          <TextInput
                            style={styles.input}
                            placeholder="https://... proof-of-fix photo URL"
                            placeholderTextColor="#94A3B8"
                            value={proofPhotoUrl}
                            onChangeText={setProofPhotoUrl}
                            autoCapitalize="none"
                          />
                          <View style={styles.proofActions}>
                            <TouchableOpacity
                              style={[styles.actionBtn, styles.cancelBtn, { flex: 1 }]}
                              onPress={() => setActiveTicketId(null)}
                            >
                              <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[
                                styles.actionBtn,
                                styles.resolveBtn,
                                { flex: 2 },
                                isBusy && styles.disabledBtn,
                              ]}
                              disabled={isBusy}
                              onPress={() => handleResolveJob(ticket.id)}
                            >
                              <Text style={styles.actionBtnText}>
                                {isBusy ? 'Saving...' : 'Confirm Resolved'}
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  {ticket.status === 'RESOLVED' && ticket.photoAfterUrl && (
                    <Text style={styles.resolvedNote}>
                      Resolved • Proof attached{ticket.rating ? ` • Rated ${ticket.rating}/5` : ''}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <TouchableOpacity style={styles.signOutBtn} onPress={logoutUser}>
          <Text style={styles.signOutText}>Sign Out (Maintenance Dispatch)</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

/**
 * MaintenanceNavigator Component.
 * Isolated navigation stack for Maintenance Artisans enforcing strict Role-Based Access Control.
 */
export const MaintenanceNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#D97706' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen
        name="ArtisanQueue"
        component={ArtisanQueueScreen}
        options={{ title: 'Artisan Repair Queue' }}
      />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#92400E' },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 4 },
  headerUser: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 10 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  filterChipActive: { backgroundColor: '#D97706', borderColor: '#D97706' },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  filterChipTextActive: { color: '#FFFFFF' },
  feedbackBanner: { padding: 12, borderRadius: 10, marginBottom: 12 },
  feedbackError: { backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#FCA5A5' },
  feedbackSuccess: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  feedbackText: { fontSize: 12, fontWeight: '600' },
  feedbackErrorText: { color: '#991B1B' },
  feedbackSuccessText: { color: '#166534' },
  centeredBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  mutedText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  refreshBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
  },
  refreshBtnText: { color: '#92400E', fontSize: 12, fontWeight: '700' },
  list: { gap: 12, marginBottom: 20 },
  ticketCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderColor: '#E2E8F0',
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  ticketLocation: { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 10, fontWeight: '800' },
  ticketMeta: { fontSize: 11, fontWeight: '600', color: '#64748B', marginBottom: 6 },
  ticketDescription: { fontSize: 13, color: '#334155', marginBottom: 12, lineHeight: 18 },
  actionBtn: { paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  startBtn: { backgroundColor: '#D97706' },
  resolveBtn: { backgroundColor: '#059669' },
  cancelBtn: { backgroundColor: '#E2E8F0' },
  disabledBtn: { opacity: 0.6 },
  actionBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  cancelBtnText: { color: '#334155', fontSize: 12, fontWeight: '700' },
  resolveSection: { marginTop: 4 },
  proofForm: { gap: 8 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    color: '#0F172A',
  },
  proofActions: { flexDirection: 'row', gap: 8 },
  resolvedNote: { fontSize: 11, fontWeight: '600', color: '#047857', marginTop: 4 },
  signOutBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  signOutText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
