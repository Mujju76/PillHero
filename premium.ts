import type { User } from "@shared/schema";

/**
 * Premium status types
 */
export type PremiumStatus = "free" | "care" | "family";

/**
 * Feature access matrix for each plan
 */
export const FEATURE_ACCESS = {
  free: {
    addMedications: true,
    editMedications: true,
    deleteMedications: true,
    basicReminders: true,
    darkMode: true,
    refillReminders: true,
  },
  care: {
    addMedications: true,
    editMedications: true,
    deleteMedications: true,
    basicReminders: true,
    darkMode: true,
    refillReminders: true,
    missedDoseStats: true,
    snoozeReminders: true,
    backupRestore: true,
    advancedAlerts: true,
  },
  family: {
    addMedications: true,
    editMedications: true,
    deleteMedications: true,
    basicReminders: true,
    darkMode: true,
    refillReminders: true,
    missedDoseStats: true,
    snoozeReminders: true,
    backupRestore: true,
    advancedAlerts: true,
    familyAlerts: true,
    multiDeviceSync: true,
    cloudBackup: true,
    familyDashboard: true,
  },
} as const;

/**
 * Check if a user has access to a specific feature
 */
export function hasFeatureAccess(
  user: User | null,
  feature: keyof typeof FEATURE_ACCESS.free
): boolean {
  if (!user) return false;

  const status = (user.premiumStatus || "free") as PremiumStatus;
  const features = FEATURE_ACCESS[status];

  return feature in features && (features[feature as keyof typeof features] === true);
}

/**
 * Check if user is premium (any paid plan)
 */
export function isPremium(user: User | null): boolean {
  if (!user) return false;
  return user.premiumStatus !== "free" && user.premiumStatus !== null;
}

/**
 * Get premium status with human-readable name
 */
export function getPremiumStatusLabel(status: PremiumStatus): string {
  const labels: Record<PremiumStatus, string> = {
    free: "Free Plan",
    care: "Care Plan",
    family: "Family Plan",
  };
  return labels[status] || "Free Plan";
}

/**
 * Get plan price information
 */
export function getPlanPricing(plan: PremiumStatus, billing: "monthly" | "yearly" = "monthly") {
  const pricing = {
    free: { monthly: "Free", yearly: "Free" },
    care: { monthly: "₹79/month", yearly: "₹399/year" },
    family: { monthly: "₹159/month", yearly: "₹699/year" },
  };
  return pricing[plan]?.[billing] || "Free";
}
