import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertMedicationSchema, insertMedicationLogSchema, insertFamilyContactSchema } from "@shared/schema";
import { sendFCMNotification } from "./firebase";
import { findInteractions } from "./drugInteractions";
import { format } from "date-fns";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // User routes
  app.post("/api/users", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByName(data.name);
      if (existingUser) {
        return res.json(existingUser);
      }
      
      const user = await storage.createUser(data);
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const updates = req.body;
      console.log(`[API] PATCH /api/users/${req.params.id}`, updates);
      const user = await storage.updateUser(req.params.id, updates);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      console.log(`[API] User updated:`, user);
      res.json(user);
    } catch (error: any) {
      console.error(`[API] Error updating user:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  // Medication routes
  app.get("/api/medications", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      const medications = await storage.getMedications(userId);
      res.json(medications);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/medications", async (req, res) => {
    try {
      const data = insertMedicationSchema.parse(req.body);
      const medication = await storage.createMedication(data);
      res.json(medication);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/medications/:id", async (req, res) => {
    try {
      const updates = req.body;
      console.log(`[API] PATCH /api/medications/${req.params.id}`, updates);
      const medication = await storage.updateMedication(req.params.id, updates);
      if (!medication) {
        return res.status(404).json({ error: "Medication not found" });
      }
      console.log(`[API] Medication updated:`, medication);
      res.json(medication);
    } catch (error: any) {
      console.error(`[API] Error updating medication:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/medications/:id", async (req, res) => {
    try {
      await storage.deleteMedication(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Medication log routes
  app.get("/api/medication-logs", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      const date = req.query.date as string | undefined;
      
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }
      
      const logs = await storage.getMedicationLogs(userId, date);
      res.json(logs);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/medication-logs", async (req, res) => {
    try {
      const data = insertMedicationLogSchema.parse(req.body);
      
      // Check if already taken today
      const alreadyTaken = await storage.checkMedicationTaken(data.medicationId, data.date);
      if (alreadyTaken) {
        return res.status(400).json({ error: "Medication already taken today" });
      }
      
      const log = await storage.logMedicationTaken(data);
      
      // Update user points and gamification
      const medication = await storage.getMedication(data.medicationId);
      if (medication) {
        const user = await storage.getUser(data.userId);
        if (user) {
          const newPoints = user.points + 10;
          const newLevel = Math.floor(newPoints / 100) + 1;
          
          // Calculate streak (simplified - just increment for now)
          const today = format(new Date(), "yyyy-MM-dd");
          const todayLogs = await storage.getMedicationLogs(user.id, today);
          const allMedications = await storage.getMedications(user.id);
          
          let newStreak = user.streak;
          if (todayLogs.length === allMedications.length) {
            // All meds taken today, increment streak
            newStreak = user.streak + 1;
          }
          
          await storage.updateUser(user.id, {
            points: newPoints,
            level: newLevel,
            streak: newStreak,
          });
        }
      }
      
      res.json(log);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Family contact routes (Premium: Family plan only)
  app.get("/api/family-contacts", async (req, res) => {
    try {
      const userId = req.query.userId as string;
      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      // Check if user has Family plan
      const user = await storage.getUser(userId);
      if (!user || user.premiumStatus !== "family") {
        return res.status(403).json({ error: "Family contacts require Family plan" });
      }

      const contacts = await storage.getFamilyContacts(userId);
      res.json(contacts);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/family-contacts", async (req, res) => {
    try {
      const data = insertFamilyContactSchema.parse(req.body);
      
      // Check if user has Family plan
      const user = await storage.getUser(data.userId);
      if (!user || user.premiumStatus !== "family") {
        return res.status(403).json({ error: "Family contacts require Family plan" });
      }

      const contact = await storage.createFamilyContact(data);
      console.log(`[API] Family contact created:`, contact);
      res.json(contact);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/family-contacts/:id", async (req, res) => {
    try {
      const updates = req.body;
      console.log(`[API] PATCH /api/family-contacts/${req.params.id}`, updates);
      const contact = await storage.updateFamilyContact(req.params.id, updates);
      if (!contact) {
        return res.status(404).json({ error: "Family contact not found" });
      }
      res.json(contact);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/family-contacts/:id", async (req, res) => {
    try {
      await storage.deleteFamilyContact(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // FCM (Firebase Cloud Messaging) routes
  app.post("/api/fcm/register", async (req, res) => {
    try {
      const { userId, fcmToken } = req.body;
      
      if (!userId || !fcmToken) {
        return res.status(400).json({ error: "userId and fcmToken are required" });
      }

      console.log(`[FCM] Registering token for user ${userId}`);
      
      // Check if user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Update user with FCM token
      const updatedUser = await storage.updateUser(userId, {
        fcmToken: fcmToken,
        notificationsEnabled: true,
      });

      console.log(`[FCM] Token registered successfully for user ${userId}`);
      res.json({ success: true, user: updatedUser });
    } catch (error: any) {
      console.error(`[FCM] Registration error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/fcm/send-test", async (req, res) => {
    try {
      const { userId, title, body } = req.body;

      if (!userId || !title || !body) {
        return res.status(400).json({ error: "userId, title, and body are required" });
      }

      console.log(`[FCM] Sending test notification to user ${userId}`);

      // Get user and their FCM token
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (!user.fcmToken) {
        return res.status(400).json({ error: "User does not have FCM token registered" });
      }

      // Send actual FCM notification
      const messageId = await sendFCMNotification(user.fcmToken, title, body);

      res.json({
        success: true,
        message: "Test notification sent",
        messageId,
        notification: { title, body },
      });
    } catch (error: any) {
      console.error(`[FCM] Send test error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  // Drug Interaction routes
  app.post("/api/interactions/check", async (req, res) => {
    try {
      const { userId, medicationName } = req.body;

      if (!userId || !medicationName) {
        return res.status(400).json({ error: "userId and medicationName are required" });
      }

      console.log(`[Interactions] Checking interactions for ${medicationName} (user: ${userId})`);

      // Get user's current medications
      const userMedications = await storage.getMedications(userId);
      const existingDrugNames = userMedications.map(m => m.name);

      // Find interactions
      const interactions = findInteractions(medicationName, existingDrugNames);

      console.log(`[Interactions] Found ${interactions.length} interactions for ${medicationName}`);

      // Save interactions to database and trigger notifications
      for (const interaction of interactions) {
        // Check if interaction already exists
        const exists = await storage.checkInteractionExists(
          userId,
          interaction.interactingDrugs[0],
          interaction.interactingDrugs[1]
        );

        if (!exists) {
          // Save interaction
          await storage.createInteraction({
            userId,
            drugA: interaction.interactingDrugs[0].toLowerCase(),
            drugB: interaction.interactingDrugs[1].toLowerCase(),
            severity: interaction.severity,
            description: interaction.description,
          });

          // Send FCM notification for major/moderate interactions
          if ((interaction.severity === "major" || interaction.severity === "moderate")) {
            const user = await storage.getUser(userId);
            if (user && user.fcmToken && user.notificationsEnabled) {
              await sendFCMNotification(
                user.fcmToken,
                `⚠ Drug Interaction Detected`,
                `${interaction.interactingDrugs[0]} + ${interaction.interactingDrugs[1]}: ${interaction.severity.toUpperCase()}`,
                {
                  severity: interaction.severity,
                  drugs: interaction.interactingDrugs.join(", "),
                  description: interaction.description,
                }
              );
            }
          }
        }
      }

      res.json({
        success: true,
        interactions,
        message: interactions.length === 0 ? "No interactions found" : `Found ${interactions.length} interaction(s)`,
      });
    } catch (error: any) {
      console.error(`[Interactions] Check error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/interactions/all", async (req, res) => {
    try {
      const userId = req.query.userId as string;

      if (!userId) {
        return res.status(400).json({ error: "userId is required" });
      }

      console.log(`[Interactions] Fetching all interactions for user ${userId}`);

      const interactions = await storage.getInteractions(userId);

      res.json({
        success: true,
        interactions,
        total: interactions.length,
      });
    } catch (error: any) {
      console.error(`[Interactions] Get all error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  // Premium Subscription routes
  app.post("/api/subscription/update", async (req, res) => {
    try {
      const { userId, plan, stripeCustomerId, stripeSubscriptionId, subscriptionEndDate } = req.body;

      if (!userId || !plan) {
        return res.status(400).json({ error: "userId and plan are required" });
      }

      console.log(`[Subscription] Updating subscription for user ${userId} to plan ${plan}`);

      // Validate plan
      if (!["free", "care", "family"].includes(plan)) {
        return res.status(400).json({ error: "Invalid plan" });
      }

      // Update user with new plan
      const updates: any = {
        premiumStatus: plan,
      };

      if (stripeCustomerId) updates.stripeCustomerId = stripeCustomerId;
      if (stripeSubscriptionId) updates.stripeSubscriptionId = stripeSubscriptionId;
      if (subscriptionEndDate) updates.subscriptionEndDate = new Date(subscriptionEndDate);

      const updatedUser = await storage.updateUser(userId, updates);

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      console.log(`[Subscription] User ${userId} upgraded to ${plan}:`, updatedUser);

      res.json({
        success: true,
        user: updatedUser,
        message: `Successfully upgraded to ${plan} plan`,
      });
    } catch (error: any) {
      console.error(`[Subscription] Update error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  // Stripe Webhook Handler
  app.post("/api/stripe/webhook", async (req, res) => {
    try {
      const event = req.body;
      const eventType = event.type;

      console.log(`[Stripe] Webhook received: ${eventType}`);

      // Handle subscription created/updated events
      if (eventType === "customer.subscription.created" || eventType === "customer.subscription.updated") {
        const subscription = event.data.object;
        const customerId = subscription.customer;
        const status = subscription.status;

        console.log(`[Stripe] Processing subscription for customer ${customerId}, status: ${status}`);

        // Only process active or trialing subscriptions
        if (status !== "active" && status !== "trialing") {
          return res.json({ received: true });
        }

        // Get the plan from subscription items
        const items = subscription.items?.data || [];
        let plan = "free";

        if (items.length > 0) {
          const priceId = items[0].price?.id;
          const priceNickname = items[0].price?.nickname?.toLowerCase() || "";

          // Map Stripe price to plan
          if (priceNickname.includes("family")) {
            plan = "family";
          } else if (priceNickname.includes("care")) {
            plan = "care";
          }

          console.log(`[Stripe] Detected plan from price: ${priceId} -> ${plan}`);
        }

        // Find user by Stripe customer ID
        const allUsers = await storage.getAllUsers?.();
        const user = allUsers?.find((u) => u.stripeCustomerId === customerId);

        if (!user) {
          console.log(`[Stripe] No user found for customer ${customerId}`);
          return res.json({ received: true });
        }

        // Update user's subscription
        const updatedUser = await storage.updateUser(user.id, {
          premiumStatus: plan,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscription.id,
          subscriptionEndDate: new Date(subscription.current_period_end * 1000),
        });

        console.log(`[Stripe] Updated user ${user.id} to plan ${plan}:`, updatedUser);
      }

      // Handle subscription deleted (downgrade to free)
      if (eventType === "customer.subscription.deleted") {
        const subscription = event.data.object;
        const customerId = subscription.customer;

        console.log(`[Stripe] Subscription deleted for customer ${customerId}, downgrading to free`);

        const allUsers = await storage.getAllUsers?.();
        const user = allUsers?.find((u) => u.stripeCustomerId === customerId);

        if (user) {
          const updatedUser = await storage.updateUser(user.id, {
            premiumStatus: "free",
          });

          console.log(`[Stripe] Downgraded user ${user.id} to free plan:`, updatedUser);
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error(`[Stripe] Webhook error:`, error);
      res.status(400).json({ error: error.message });
    }
  });

  return httpServer;
}
