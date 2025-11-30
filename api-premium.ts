import type { User } from "@shared/schema";

const API_BASE = "/api";

/**
 * Upgrade user to premium plan
 */
export async function upgradeToPremium(
  userId: string,
  plan: "care" | "family"
): Promise<User> {
  console.log("[API] Upgrading user to premium:", { userId, plan });

  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ premiumStatus: plan }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to upgrade to premium");
  }

  const updatedUser: User = await res.json();
  console.log("[API] Upgrade successful:", updatedUser);
  return updatedUser;
}

/**
 * Downgrade user back to free plan
 */
export async function downgradeToPlan(
  userId: string,
  plan: "free" | "care" | "family" = "free"
): Promise<User> {
  console.log("[API] Downgrading user:", { userId, plan });

  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ premiumStatus: plan }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to downgrade plan");
  }

  const updatedUser: User = await res.json();
  console.log("[API] Downgrade successful:", updatedUser);
  return updatedUser;
}

/**
 * Get premium status for a user
 */
export async function getPremiumStatus(userId: string): Promise<{
  status: string;
  isActive: boolean;
  expiresAt?: string;
}> {
  console.log("[API] Checking premium status for:", userId);

  const res = await fetch(`${API_BASE}/users/${userId}`);

  if (!res.ok) {
    throw new Error("Failed to check premium status");
  }

  const user: User = await res.json();
  const isActive = user.premiumStatus !== "free" && user.premiumStatus !== null;

  return {
    status: user.premiumStatus || "free",
    isActive,
    expiresAt: user.subscriptionEndDate?.toString(),
  };
}

/**
 * Get list of available plans
 */
export function getAvailablePlans() {
  return [
    {
      id: "free",
      name: "Free Plan",
      price: "Free",
      yearly: "Free",
      description: "Get started with medication tracking",
      features: [
        "Add & edit medications",
        "Basic reminders",
        "Dark mode",
        "Refill reminders",
        "Delete medications",
      ],
    },
    {
      id: "care",
      name: "Care Plan",
      price: "₹79/month",
      yearly: "₹399/year",
      description: "Enhanced features for better tracking",
      features: [
        "Everything in Free +",
        "Missed dose statistics",
        "Snooze reminders",
        "Backup & restore",
        "Advanced alerts",
      ],
      popular: true,
    },
    {
      id: "family",
      name: "Family Plan",
      price: "₹159/month",
      yearly: "₹699/year",
      description: "Share health records with family",
      features: [
        "Everything in Care +",
        "Family notifications",
        "Multi-device sync",
        "Cloud backup",
        "Family dashboard",
      ],
    },
  ];
}
