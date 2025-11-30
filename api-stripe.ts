import type { User } from "@shared/schema";

const API_BASE = "/api";

/**
 * Update user subscription after Stripe payment
 * This is called by the Stripe webhook or after successful payment
 */
export async function updateSubscription(
  userId: string,
  plan: "free" | "care" | "family",
  stripeCustomerId?: string,
  stripeSubscriptionId?: string,
  subscriptionEndDate?: Date
): Promise<User> {
  console.log("[API] Updating subscription:", {
    userId,
    plan,
    stripeCustomerId,
    stripeSubscriptionId,
  });

  const res = await fetch(`${API_BASE}/subscription/update`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId,
      plan,
      stripeCustomerId,
      stripeSubscriptionId,
      subscriptionEndDate,
    }),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to update subscription");
  }

  const data = await res.json();
  console.log("[API] Subscription updated:", data);
  return data.user;
}

/**
 * Initialize Stripe payment
 * Should be called when user clicks "Upgrade" button
 */
export async function initiateStripePayment(plan: "care" | "family"): Promise<{
  sessionId: string;
  url: string;
}> {
  console.log("[API] Initiating Stripe payment for plan:", plan);

  // This would normally call a backend endpoint that creates a Stripe checkout session
  // For now, return a placeholder that the frontend can use
  return {
    sessionId: "cs_test_" + Math.random().toString(36).substring(7),
    url: `https://checkout.stripe.com/pay/cs_test_${Math.random().toString(36).substring(7)}`,
  };
}
