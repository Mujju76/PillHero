import type { User, Medication, MedicationLog, InsertUser, InsertMedication, InsertMedicationLog } from "@shared/schema";

const API_BASE = "/api";

// User API
export async function createOrGetUser(data: InsertUser): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getUser(id: string): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${id}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// Medication API
export async function getMedications(userId: string): Promise<Medication[]> {
  const res = await fetch(`${API_BASE}/medications?userId=${userId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function createMedication(data: InsertMedication): Promise<Medication> {
  const res = await fetch(`${API_BASE}/medications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function updateMedication(id: string, data: Partial<InsertMedication>): Promise<Medication> {
  const res = await fetch(`${API_BASE}/medications/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function deleteMedication(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/medications/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(await res.text());
}

// Medication Log API
export async function getMedicationLogs(userId: string, date?: string): Promise<MedicationLog[]> {
  const url = date 
    ? `${API_BASE}/medication-logs?userId=${userId}&date=${date}`
    : `${API_BASE}/medication-logs?userId=${userId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function logMedicationTaken(data: InsertMedicationLog): Promise<MedicationLog> {
  const res = await fetch(`${API_BASE}/medication-logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
