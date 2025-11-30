import { db } from "../db";
import { 
  users, 
  medications, 
  medicationLogs,
  familyContacts,
  drugInteractions,
  type User, 
  type InsertUser,
  type Medication,
  type InsertMedication,
  type MedicationLog,
  type InsertMedicationLog,
  type FamilyContact,
  type InsertFamilyContact,
  type DrugInteraction,
  type InsertDrugInteraction
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByName(name: string): Promise<User | undefined>;
  getAllUsers?(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined>;

  // Medication operations
  getMedications(userId: string): Promise<Medication[]>;
  getMedication(id: string): Promise<Medication | undefined>;
  createMedication(medication: InsertMedication): Promise<Medication>;
  updateMedication(id: string, updates: Partial<InsertMedication>): Promise<Medication | undefined>;
  deleteMedication(id: string): Promise<void>;

  // Medication log operations
  getMedicationLogs(userId: string, date?: string): Promise<MedicationLog[]>;
  logMedicationTaken(log: InsertMedicationLog): Promise<MedicationLog>;
  checkMedicationTaken(medicationId: string, date: string): Promise<boolean>;

  // Family contact operations
  getFamilyContacts(userId: string): Promise<FamilyContact[]>;
  getFamilyContact(id: string): Promise<FamilyContact | undefined>;
  createFamilyContact(contact: InsertFamilyContact): Promise<FamilyContact>;
  updateFamilyContact(id: string, updates: Partial<InsertFamilyContact>): Promise<FamilyContact | undefined>;
  deleteFamilyContact(id: string): Promise<void>;

  // Drug interaction operations
  getInteractions(userId: string): Promise<DrugInteraction[]>;
  createInteraction(interaction: InsertDrugInteraction): Promise<DrugInteraction>;
  checkInteractionExists(userId: string, drugA: string, drugB: string): Promise<boolean>;
  deleteInteraction(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByName(name: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.name, name));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Medication operations
  async getMedications(userId: string): Promise<Medication[]> {
    return await db
      .select()
      .from(medications)
      .where(and(eq(medications.userId, userId), eq(medications.active, true)))
      .orderBy(medications.time);
  }

  async getMedication(id: string): Promise<Medication | undefined> {
    const [medication] = await db
      .select()
      .from(medications)
      .where(eq(medications.id, id));
    return medication;
  }

  async createMedication(medication: InsertMedication): Promise<Medication> {
    const [newMedication] = await db
      .insert(medications)
      .values(medication)
      .returning();
    return newMedication;
  }

  async updateMedication(id: string, updates: Partial<InsertMedication>): Promise<Medication | undefined> {
    const [medication] = await db
      .update(medications)
      .set(updates)
      .where(eq(medications.id, id))
      .returning();
    return medication;
  }

  async deleteMedication(id: string): Promise<void> {
    await db
      .update(medications)
      .set({ active: false })
      .where(eq(medications.id, id));
  }

  // Medication log operations
  async getMedicationLogs(userId: string, date?: string): Promise<MedicationLog[]> {
    if (date) {
      return await db
        .select()
        .from(medicationLogs)
        .where(and(eq(medicationLogs.userId, userId), eq(medicationLogs.date, date)))
        .orderBy(desc(medicationLogs.takenAt));
    }
    return await db
      .select()
      .from(medicationLogs)
      .where(eq(medicationLogs.userId, userId))
      .orderBy(desc(medicationLogs.takenAt));
  }

  async logMedicationTaken(log: InsertMedicationLog): Promise<MedicationLog> {
    const [medicationLog] = await db
      .insert(medicationLogs)
      .values(log)
      .returning();
    return medicationLog;
  }

  async checkMedicationTaken(medicationId: string, date: string): Promise<boolean> {
    const [log] = await db
      .select()
      .from(medicationLogs)
      .where(and(
        eq(medicationLogs.medicationId, medicationId),
        eq(medicationLogs.date, date)
      ));
    return !!log;
  }

  // Family contact operations
  async getFamilyContacts(userId: string): Promise<FamilyContact[]> {
    return await db
      .select()
      .from(familyContacts)
      .where(eq(familyContacts.userId, userId))
      .orderBy(familyContacts.createdAt);
  }

  async getFamilyContact(id: string): Promise<FamilyContact | undefined> {
    const [contact] = await db
      .select()
      .from(familyContacts)
      .where(eq(familyContacts.id, id));
    return contact;
  }

  async createFamilyContact(contact: InsertFamilyContact): Promise<FamilyContact> {
    const [newContact] = await db
      .insert(familyContacts)
      .values(contact)
      .returning();
    return newContact;
  }

  async updateFamilyContact(id: string, updates: Partial<InsertFamilyContact>): Promise<FamilyContact | undefined> {
    const [contact] = await db
      .update(familyContacts)
      .set(updates)
      .where(eq(familyContacts.id, id))
      .returning();
    return contact;
  }

  async deleteFamilyContact(id: string): Promise<void> {
    await db.delete(familyContacts).where(eq(familyContacts.id, id));
  }

  // Drug interaction operations
  async getInteractions(userId: string): Promise<DrugInteraction[]> {
    return await db
      .select()
      .from(drugInteractions)
      .where(eq(drugInteractions.userId, userId))
      .orderBy(desc(drugInteractions.createdAt));
  }

  async createInteraction(interaction: InsertDrugInteraction): Promise<DrugInteraction> {
    const [newInteraction] = await db
      .insert(drugInteractions)
      .values(interaction)
      .returning();
    return newInteraction;
  }

  async checkInteractionExists(userId: string, drugA: string, drugB: string): Promise<boolean> {
    const normalizedA = drugA.toLowerCase().trim();
    const normalizedB = drugB.toLowerCase().trim();
    
    const existing = await db
      .select()
      .from(drugInteractions)
      .where(
        and(
          eq(drugInteractions.userId, userId),
          and(
            eq(drugInteractions.drugA, normalizedA),
            eq(drugInteractions.drugB, normalizedB)
          )
        )
      );
    
    return existing.length > 0;
  }

  async deleteInteraction(id: string): Promise<void> {
    await db
      .delete(drugInteractions)
      .where(eq(drugInteractions.id, id));
  }
}

export const storage = new DatabaseStorage();
