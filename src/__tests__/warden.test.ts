import { getWardenDashboardMetrics } from '../api/wardenService';
import { AuthService } from '../api/authService';

describe('Warden Dashboard & Auth Security Helpers', () => {
  test('returns live numeric metrics without NaN or negative values', async () => {
    const metrics = await getWardenDashboardMetrics();

    expect(typeof metrics.totalBeds).toBe('number');
    expect(typeof metrics.allocatedBeds).toBe('number');
    expect(typeof metrics.availableBeds).toBe('number');
    expect(typeof metrics.activeHolds).toBe('number');
    expect(typeof metrics.occupancyPercentage).toBe('number');
    expect(typeof metrics.pendingClearances).toBe('number');
    expect(typeof metrics.openMaintenanceTickets).toBe('number');
    expect(typeof metrics.emergencyMaintenanceTickets).toBe('number');

    expect(metrics.totalBeds).toBeGreaterThanOrEqual(0);
    expect(metrics.availableBeds).toBeGreaterThanOrEqual(0);
    expect(metrics.occupancyPercentage).toBeGreaterThanOrEqual(0);
    expect(metrics.occupancyPercentage).toBeLessThanOrEqual(100);
    expect(metrics.emergencyMaintenanceTickets).toBeLessThanOrEqual(metrics.openMaintenanceTickets);
  });

  test('constantTimeEqual accurately compares matching and non-matching strings', () => {
    expect(AuthService.constantTimeEqual('abc123', 'abc123')).toBe(true);
    expect(AuthService.constantTimeEqual('abc123', 'abc124')).toBe(false);
    expect(AuthService.constantTimeEqual('short', 'much-longer')).toBe(false);
    expect(AuthService.constantTimeEqual('', '')).toBe(true);
  });
});
