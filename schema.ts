import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").unique(),
  level: integer("level").notNull().default(1),
  points: integer("points").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  badges: jsonb("badges").notNull().default([]),
  premiumStatus: text("premium_status").notNull().default("free"), // free, care, family
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionEndDate: timestamp("subscription_end_date"),
  fcmToken: text("fcm_token"), // Firebase Cloud Messaging token for push notifications
  notificationsEnabled: boolean("notifications_enabled").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const selectUserSchema = createInsertSchema(users);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Medications table
export const medications = pgTable("medications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  dosage: text("dosage").notNull(),
  time: text("time").notNull(), // Primary time HH:mm format
  frequency: integer("frequency").notNull().default(1), // Times per day
  times: jsonb("times").notNull().default([]), // Array of times ["08:00", "14:00", "20:00"]
  frequencyInterval: integer("frequency_interval").notNull().default(1), // Repeat every X days (1=daily, 2=every 2 days, etc.)
  category: text("category").notNull().default("pill"), // pill, liquid, injection
  color: text("color").notNull().default("bg-blue-100 text-blue-700"),
  startDate: text("start_date"), // yyyy-MM-dd format
  endDate: text("end_date"), // yyyy-MM-dd format (optional)
  notes: text("notes"), // Optional notes
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMedicationSchema = createInsertSchema(medications).omit({
  id: true,
  createdAt: true,
});

export const selectMedicationSchema = createInsertSchema(medications);

export type InsertMedication = z.infer<typeof insertMedicationSchema>;
export type Medication = typeof medications.$inferSelect;

// Medication logs - tracks when medications are taken
export const medicationLogs = pgTable("medication_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  medicationId: varchar("medication_id").notNull().references(() => medications.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  takenAt: timestamp("taken_at").notNull().defaultNow(),
  date: text("date").notNull(), // yyyy-MM-dd format for easy querying
  status: text("status").notNull().default("taken"), // taken, missed
});

export const insertMedicationLogSchema = createInsertSchema(medicationLogs).omit({
  id: true,
  takenAt: true,
});

export const selectMedicationLogSchema = createInsertSchema(medicationLogs);

export type InsertMedicationLog = z.infer<typeof insertMedicationLogSchema>;
export type MedicationLog = typeof medicationLogs.$inferSelect;

// Family contacts - for Family plan users to manage family members
export const familyContacts = pgTable("family_contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(), // Family member name
  relationship: text("relationship").notNull(), // mother, father, spouse, child, sibling, etc.
  email: text("email"),
  phone: text("phone"),
  notifications: boolean("notifications").notNull().default(false), // Receive medication alerts
  canViewMeds: boolean("can_view_meds").notNull().default(false), // Can see medications
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFamilyContactSchema = createInsertSchema(familyContacts).omit({
  id: true,
  createdAt: true,
});

export const selectFamilyContactSchema = createInsertSchema(familyContacts);

export type InsertFamilyContact = z.infer<typeof insertFamilyContactSchema>;
export type FamilyContact = typeof familyContacts.$inferSelect;

// Drug interactions - tracks detected drug-drug interactions
export const drugInteractions = pgTable("drug_interactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  drugA: text("drug_a").notNull(),
  drugB: text("drug_b").notNull(),
  severity: text("severity").notNull().default("minor"), // minor, moderate, major
  description: text("description").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDrugInteractionSchema = createInsertSchema(drugInteractions).omit({
  id: true,
  createdAt: true,
});

export const selectDrugInteractionSchema = createInsertSchema(drugInteractions);

export type InsertDrugInteraction = z.infer<typeof insertDrugInteractionSchema>;
export type DrugInteraction = typeof drugInteractions.$inferSelect;
