import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { StudentTabParamList } from './types';
import { EligibilityScreen } from '../screens/EligibilityScreen';
import { BallotingSelectorScreen } from '../screens/BallotingSelectorScreen';
import { BallotingCountdownScreen } from '../screens/BallotingCountdownScreen';
import { BedspaceLockScreen } from '../screens/BedspaceLockScreen';
import { ClearanceScreen } from '../screens/ClearanceScreen';
import { PaymentHoldScreen } from '../screens/PaymentHoldScreen';
import { StudentGatePassScreen } from '../screens/StudentGatePassScreen';
import { StudentMaintenanceScreen } from '../screens/StudentMaintenanceScreen';
import { ExeatScreen } from '../screens/ExeatScreen';
import { RoommateScreen } from '../screens/RoommateScreen';
import { EmergencySOSScreen } from '../screens/EmergencySOSScreen';
import { useAuthStore } from '../store/useAuthStore';

const Tab = createBottomTabNavigator<StudentTabParamList>();
const BallotingStackNav = createNativeStackNavigator();

/**
 * Nested stack navigator for Balloting workflow (Countdown → Selector → Bedspace Lock).
 */
const BallotingStackNavigator: React.FC = () => {
  return (
    <BallotingStackNav.Navigator screenOptions={{ headerShown: false }}>
      <BallotingStackNav.Screen name="BallotingSelector" component={BallotingSelectorScreen} />
      <BallotingStackNav.Screen name="BallotingCountdown" component={BallotingCountdownScreen} />
      <BallotingStackNav.Screen name="BedspaceLock" component={BedspaceLockScreen} />
    </BallotingStackNav.Navigator>
  );
};

/**
 * StudentNavigator Component.
 * Implements isolated navigation tab/stack tree for UNILAG Student role.
 * Guides student through the full accommodation lifecycle:
 * Eligibility → Balloting → Clearance → Payment → GatePass → Maintenance → Night Exeat → Roommates → Panic SOS.
 */
export const StudentNavigator: React.FC = () => {
  const { logoutUser } = useAuthStore();

  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#7A0000',
        },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
        tabBarActiveTintColor: '#7A0000',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2E8F0',
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
        headerRight: () => (
          <TouchableOpacity onPress={logoutUser} style={styles.signOutBtn}>
            <Text style={styles.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        ),
      }}
    >
      <Tab.Screen
        name="Eligibility"
        component={EligibilityScreen}
        options={{
          title: 'Eligibility',
          tabBarLabel: 'Eligibility',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>📋</Text>,
        }}
      />
      <Tab.Screen
        name="Balloting"
        component={BallotingStackNavigator}
        options={{
          title: 'Hostel Balloting',
          tabBarLabel: 'Ballot',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>🎟️</Text>,
        }}
      />
      <Tab.Screen
        name="Clearance"
        component={ClearanceScreen}
        options={{
          title: 'Digital Clearance',
          tabBarLabel: 'Clearance',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>📄</Text>,
        }}
      />
      <Tab.Screen
        name="Payment"
        component={PaymentHoldScreen}
        options={{
          title: 'Fee Payment',
          tabBarLabel: 'Payment',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>💳</Text>,
        }}
      />
      <Tab.Screen
        name="GatePass"
        component={StudentGatePassScreen}
        options={{
          title: 'Gate Pass',
          tabBarLabel: 'Pass',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>📲</Text>,
        }}
      />
      <Tab.Screen
        name="Maintenance"
        component={StudentMaintenanceScreen}
        options={{
          title: 'Facility Repairs',
          tabBarLabel: 'Repairs',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>🔧</Text>,
        }}
      />
      <Tab.Screen
        name="NightExeat"
        component={ExeatScreen}
        options={{
          title: 'Night Exeat',
          tabBarLabel: 'Exeat',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>🌙</Text>,
        }}
      />
      <Tab.Screen
        name="Roommate"
        component={RoommateScreen}
        options={{
          title: 'Roommate & Bed Swap',
          tabBarLabel: 'Roommate',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>🤝</Text>,
        }}
      />
      <Tab.Screen
        name="EmergencySOS"
        component={EmergencySOSScreen}
        options={{
          title: 'Emergency Panic SOS',
          tabBarLabel: 'SOS',
          tabBarIcon: ({ color }: { color: string }) => <Text style={{ color, fontSize: 15 }}>🚨</Text>,
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  signOutBtn: {
    marginRight: 16,
    backgroundColor: '#991B1B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
