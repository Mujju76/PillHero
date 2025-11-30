import type { FamilyContact, InsertFamilyContact } from "@shared/schema";

const API_BASE = "/api";

/**
 * Get all family contacts for a user
 */
export async function getFamilyContacts(userId: string): Promise<FamilyContact[]> {
  const res = await fetch(`${API_BASE}/family-contacts?userId=${userId}`);
  
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to fetch family contacts");
  }
  
  return await res.json();
}

/**
 * Add a new family contact
 */
export async function addFamilyContact(
  userId: string,
  contact: Omit<InsertFamilyContact, "userId">
): Promise<FamilyContact> {
  const res = await fetch(`${API_BASE}/family-contacts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...contact, userId }),
  });
  
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to add family contact");
  }
  
  return await res.json();
}

/**
 * Update a family contact
 */
export async function updateFamilyContact(
  contactId: string,
  updates: Partial<InsertFamilyContact>
): Promise<FamilyContact> {
  const res = await fetch(`${API_BASE}/family-contacts/${contactId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to update family contact");
  }
  
  return await res.json();
}

/**
 * Delete a family contact
 */
export async function deleteFamilyContact(contactId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/family-contacts/${contactId}`, {
    method: "DELETE",
  });
  
  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || "Failed to delete family contact");
  }
}
