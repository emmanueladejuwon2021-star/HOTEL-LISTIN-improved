import { AuthService } from './authService';
import { initMaintenanceTables } from './maintenanceService';
import { createClient } from '@libsql/client';

/**
 * Live summary metrics displayed on the Hall Warden Executive Dashboard.
 */
export interface WardenDashboardMetrics {
  totalBeds: number;
  allocatedBeds: number;
  availableBeds: number;
  activeHolds: number;
  occupancyPercentage: number;
  pendingClearances: number;
  openMaintenanceTickets: number;
  emergencyMaintenanceTickets: number;
}

/**
 * Fetches live operational metrics from the Turso/local libSQL databases for the Warden Dashboard.
 * Never returns fabricated placeholder counts; empty tables cleanly report 0.
 */
export const getWardenDashboardMetrics = async (): Promise<WardenDashboardMetrics> => {
  await AuthService.initializeSchema();
  const mainClient = AuthService.getDbClient();

  let totalBeds = 0;
  let allocatedBeds = 0;
  let activeHolds = 0;
  let pendingClearances = 0;

  try {
    const bedRes = await mainClient.execute({
      sql: `SELECT
              COUNT(*) as total_beds,
              SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed_beds,
              SUM(CASE WHEN status = 'LOCKED_HOLD' THEN 1 ELSE 0 END) as hold_beds
            FROM bedspaces`,
      args: [],
    });
    if (bedRes.rows.length > 0) {
      totalBeds = Number(bedRes.rows[0].total_beds || 0);
      allocatedBeds = Number(bedRes.rows[0].confirmed_beds || 0);
      activeHolds = Number(bedRes.rows[0].hold_beds || 0);
    }
  } catch {
    // bedspaces table not yet initialized
  }

  try {
    const clrRes = await mainClient.execute({
      sql: `SELECT COUNT(*) as pending_count
            FROM student_profiles
            WHERE clearance_status = 'PENDING'`,
      args: [],
    });
    if (clrRes.rows.length > 0) {
      pendingClearances = Number(clrRes.rows[0].pending_count || 0);
    }
  } catch {
    // student_profiles table empty or unavailable
  }

  let openMaintenanceTickets = 0;
  let emergencyMaintenanceTickets = 0;

  try {
    await initMaintenanceTables();
    const maintenanceClient = createClient({
      url: process.env.TURSO_DATABASE_URL || 'file:unilagstay.db',
      authToken: process.env.TURSO_AUTH_TOKEN || '',
    });
    const mntRes = await maintenanceClient.execute({
      sql: `SELECT
              COUNT(*) as open_count,
              SUM(CASE WHEN priority = 'EMERGENCY' THEN 1 ELSE 0 END) as emergency_count
            FROM maintenance_tickets
            WHERE status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')`,
      args: [],
    });
    if (mntRes.rows.length > 0) {
      openMaintenanceTickets = Number(mntRes.rows[0].open_count || 0);
      emergencyMaintenanceTickets = Number(mntRes.rows[0].emergency_count || 0);
    }
  } catch {
    // maintenance_tickets unavailable
  }

  const availableBeds = Math.max(0, totalBeds - allocatedBeds - activeHolds);
  const occupancyPercentage = totalBeds > 0 ? Math.round((allocatedBeds / totalBeds) * 100) : 0;

  return {
    totalBeds,
    allocatedBeds,
    availableBeds,
    activeHolds,
    occupancyPercentage,
    pendingClearances,
    openMaintenanceTickets,
    emergencyMaintenanceTickets,
  };
};
