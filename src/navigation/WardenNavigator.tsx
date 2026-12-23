import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { WardenStackParamList } from './types';
import { useAuthStore } from '../store/useAuthStore';
import { getWardenDashboardMetrics, WardenDashboardMetrics } from '../api/wardenService';
import { WardenClearanceQueueScreen } from '../screens/WardenClearanceQueueScreen';
import { ExeatScreen } from '../screens/ExeatScreen';
import { DisciplinaryFlagsScreen } from '../screens/DisciplinaryFlagsScreen';
import { NoticeboardBroadcastScreen } from '../screens/NoticeboardBroadcastScreen';
import { DatabaseSchemaScreen } from '../screens/DatabaseSchemaScreen';

const Stack = createNativeStackNavigator<WardenStackParamList>();

type DashboardProps = NativeStackScreenProps<WardenStackParamList, 'WardenDashboard'>;

const EMPTY_METRICS: WardenDashboardMetrics = {
  totalBeds: 0,
  allocatedBeds: 0,
  availableBeds: 0,
  activeHolds: 0,
  occupancyPercentage: 0,
  pendingClearances: 0,
  pendingExeatRequests: 0,
  activeEmergencyAlerts: 0,
  openMaintenanceTickets: 0,
  emergencyMaintenanceTickets: 0,
};

/**
 * WardenDashboardScreen Component.
 * Executive overview dashboard for Hall Wardens, Student Affairs officials, and System Admins.
 * Displays live occupancy, pending clearance packages, exeat applications, SOS alerts,
 * and quick navigation to all governance & database health modules.
 */
const WardenDashboardScreen: React.FC<DashboardProps> = ({ navigation }) => {
  const { session, logoutUser } = useAuthStore();
  const [metrics, setMetrics] = useState<WardenDashboardMetrics>(EMPTY_METRICS);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMetrics = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const data = await getWardenDashboardMetrics();
      setMetrics(data);
      setErrorMessage(null);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadMetrics(true)} />}
      >
        <View style={styles.headerCard}>
          <Text style={styles.headerTitle}>HALL WARDEN DASHBOARD</Text>
          <Text style={styles.headerSubtitle}>
            Student Clearance Review, Exeat Approvals, Occupancy & Facility Governance
          </Text>
          <Text style={styles.headerUser}>
            Officer: {session?.user.fullName || 'Hall Warden'} ({session?.user.role || 'WARDEN'})
          </Text>
        </View>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        )}

        {metrics.activeEmergencyAlerts > 0 && (
          <View style={styles.sosBanner}>
            <Text style={styles.sosTitle}>
              🚨 {metrics.activeEmergencyAlerts} ACTIVE EMERGENCY SOS ALERT(S)
            </Text>
            <Text style={styles.sosSubtitle}>
              Coordinate immediately with the Hostel Porter Station & Campus Security Patrol.
            </Text>
          </View>
        )}

        {loading ? (
          <View style={styles.centeredBox}>
            <ActivityIndicator size="large" color="#7A0000" />
            <Text style={styles.mutedText}>Loading live hostel metrics...</Text>
          </View>
        ) : (
          <View style={styles.cardsContainer}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>HALL OCCUPANCY OVERVIEW</Text>
              <Text style={[styles.metricValue, { color: '#065F46' }]}>
                {metrics.occupancyPercentage}% Capacity
              </Text>
              <Text style={styles.metricDetail}>
                {metrics.allocatedBeds.toLocaleString()} of {metrics.totalBeds.toLocaleString()} beds confirmed
                {metrics.activeHolds > 0 ? ` • ${metrics.activeHolds.toLocaleString()} on 72h hold` : ''}
                {metrics.availableBeds > 0 ? ` • ${metrics.availableBeds.toLocaleString()} available` : ''}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.metricCard}
              onPress={() => navigation.navigate('ApprovalQueue')}
            >
              <Text style={styles.metricLabel}>PENDING CLEARANCE SUBMISSIONS</Text>
              <Text style={[styles.metricValue, { color: '#D97706' }]}>
                {metrics.pendingClearances} {metrics.pendingClearances === 1 ? 'Package' : 'Packages'}
              </Text>
              <Text style={styles.metricDetail}>
                Tap to inspect student documents and issue clearance certificates →
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.metricCard}
              onPress={() => navigation.navigate('ExeatQueue')}
            >
              <Text style={styles.metricLabel}>OVERNIGHT EXEAT REQUESTS</Text>
              <Text style={[styles.metricValue, { color: '#1D4ED8' }]}>
                {metrics.pendingExeatRequests}{' '}
                {metrics.pendingExeatRequests === 1 ? 'Request' : 'Requests'}
              </Text>
              <Text style={styles.metricDetail}>
                Tap to review student overnight leave & emergency exeat applications →
              </Text>
            </TouchableOpacity>

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>OPEN MAINTENANCE TICKETS</Text>
              <Text style={[styles.metricValue, { color: '#334155' }]}>
                {metrics.openMaintenanceTickets}{' '}
                {metrics.openMaintenanceTickets === 1 ? 'Ticket' : 'Tickets'}
              </Text>
              <Text style={styles.metricDetail}>
                {metrics.emergencyMaintenanceTickets > 0
                  ? `${metrics.emergencyMaintenanceTickets} emergency ticket(s) require immediate escalation`
                  : 'No active emergency repair tickets'}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.sectionHeading}>WARDEN GOVERNANCE & SYSTEM TOOLS</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.navActionCard, { borderLeftColor: '#D97706' }]}
            onPress={() => navigation.navigate('ApprovalQueue')}
          >
            <Text style={styles.navActionTitle}>📄 Clearance Review Queue</Text>
            <Text style={styles.navActionDesc}>
              Verify uploaded medical, passport & code-of-conduct files
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navActionCard, { borderLeftColor: '#2563EB' }]}
            onPress={() => navigation.navigate('ExeatQueue')}
          >
            <Text style={styles.navActionTitle}>🌙 Night Exeat Approvals</Text>
            <Text style={styles.navActionDesc}>
              Single-tap & batch approval for student overnight leave
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navActionCard, { borderLeftColor: '#059669' }]}
            onPress={() => navigation.navigate('NoticeboardBroadcast')}
          >
            <Text style={styles.navActionTitle}>📢 Hostel Noticeboard Broadcasts</Text>
            <Text style={styles.navActionDesc}>
              Publish, pin, and archive official hall announcements
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navActionCard, { borderLeftColor: '#BE123C' }]}
            onPress={() => navigation.navigate('DisciplinaryFlags')}
          >
            <Text style={styles.navActionTitle}>⚖️ Disciplinary Flags & Blacklist</Text>
            <Text style={styles.navActionDesc}>
              Manage student sanctions, suspensions, and gate restrictions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navActionCard, { borderLeftColor: '#475569' }]}
            onPress={() => navigation.navigate('DatabaseSchema')}
          >
            <Text style={styles.navActionTitle}>🗄️ Database Schema & Seed Manager</Text>
            <Text style={styles.navActionDesc}>
              Verify 22-table integrity, seed UNILAG/CMUL hostels & inspect row metrics
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.refreshBtn} onPress={() => loadMetrics(true)}>
          <Text style={styles.refreshBtnText}>Refresh Live Metrics</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutBtn} onPress={logoutUser}>
          <Text style={styles.signOutText}>Sign Out (Warden Portal)</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

/**
 * WardenNavigator Component.
 * Isolated navigation stack for Hall Wardens and Admins enforcing strict Role-Based Access Control.
 */
export const WardenNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#7A0000' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen
        name="WardenDashboard"
        component={WardenDashboardScreen}
        options={{ title: 'Warden Executive Portal' }}
      />
      <Stack.Screen
        name="ApprovalQueue"
        component={WardenClearanceQueueScreen}
        options={{ title: 'Clearance Review Queue' }}
      />
      <Stack.Screen
        name="ExeatQueue"
        component={ExeatScreen}
        options={{ title: 'Night Exeat Review Queue' }}
      />
      <Stack.Screen
        name="NoticeboardBroadcast"
        component={NoticeboardBroadcastScreen}
        options={{ title: 'Hostel Noticeboard Broadcasts' }}
      />
      <Stack.Screen
        name="DisciplinaryFlags"
        component={DisciplinaryFlagsScreen}
        options={{ title: 'Disciplinary Governance' }}
      />
      <Stack.Screen
        name="DatabaseSchema"
        component={DatabaseSchemaScreen}
        options={{ title: 'Database Schema & Health' }}
      />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  content: { padding: 18, paddingBottom: 32 },
  headerCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#7A0000' },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 4 },
  headerUser: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 10 },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: '#991B1B', fontSize: 12, fontWeight: '600' },
  sosBanner: {
    backgroundColor: '#991B1B',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  sosTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  sosSubtitle: { color: '#FEE2E2', fontSize: 12, marginTop: 4 },
  centeredBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  mutedText: { fontSize: 12, color: '#64748B' },
  cardsContainer: { gap: 12, marginBottom: 20 },
  metricCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  metricValue: { fontSize: 26, fontWeight: '800' },
  metricDetail: { fontSize: 12, color: '#64748B', marginTop: 6, lineHeight: 17 },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  actionsGrid: { gap: 10, marginBottom: 18 },
  navActionCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
  },
  navActionTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navActionDesc: { fontSize: 12, color: '#64748B', marginTop: 3 },
  refreshBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  refreshBtnText: { color: '#334155', fontSize: 14, fontWeight: '700' },
  signOutBtn: {
    backgroundColor: '#7A0000',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  signOutText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
