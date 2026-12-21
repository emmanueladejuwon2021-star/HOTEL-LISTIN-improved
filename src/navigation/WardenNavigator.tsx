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
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { WardenStackParamList } from './types';
import { useAuthStore } from '../store/useAuthStore';
import { getWardenDashboardMetrics, WardenDashboardMetrics } from '../api/wardenService';

const Stack = createNativeStackNavigator<WardenStackParamList>();

const EMPTY_METRICS: WardenDashboardMetrics = {
  totalBeds: 0,
  allocatedBeds: 0,
  availableBeds: 0,
  activeHolds: 0,
  occupancyPercentage: 0,
  pendingClearances: 0,
  openMaintenanceTickets: 0,
  emergencyMaintenanceTickets: 0,
};

/**
 * WardenDashboardScreen Component.
 * Executive overview dashboard for Hall Wardens and Student Affairs Division officials.
 * Displays live occupancy, pending clearance packages, and open maintenance alerts from the database.
 */
const WardenDashboardScreen: React.FC = () => {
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
            Student Clearance Review, Occupancy Metrics & Facility Governance
          </Text>
          <Text style={styles.headerUser}>
            Warden: {session?.user.fullName || 'Hall Warden'} ({session?.user.email || 'N/A'})
          </Text>
        </View>

        {errorMessage && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage}</Text>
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

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>PENDING CLEARANCE SUBMISSIONS</Text>
              <Text style={[styles.metricValue, { color: '#D97706' }]}>
                {metrics.pendingClearances} {metrics.pendingClearances === 1 ? 'Package' : 'Packages'}
              </Text>
              <Text style={styles.metricDetail}>
                Awaiting Warden document inspection and certificate hash issuance
              </Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>OPEN MAINTENANCE TICKETS</Text>
              <Text style={[styles.metricValue, { color: '#1D4ED8' }]}>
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
 * Isolated navigation stack for Hall Wardens enforcing strict Role-Based Access Control.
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
  centeredBox: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  mutedText: { fontSize: 12, color: '#64748B' },
  cardsContainer: { gap: 14, marginBottom: 18 },
  metricCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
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
  metricValue: { fontSize: 28, fontWeight: '800' },
  metricDetail: { fontSize: 12, color: '#64748B', marginTop: 6, lineHeight: 17 },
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
