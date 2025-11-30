import { db } from "../db";
import { users, medications } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Create demo user
  const [demoUser] = await db
    .insert(users)
    .values({
      name: "Demo User",
      email: "demo@pillhero.com",
      level: 3,
      points: 250,
      streak: 7,
      badges: ["beginner", "7-day-streak"],
    })
    .onConflictDoNothing()
    .returning();

  if (demoUser) {
    console.log("Created demo user:", demoUser.name);

    // Create demo medications
    const demoMedications = [
      {
        userId: demoUser.id,
        name: "Amoxicillin",
        dosage: "500mg",
        time: "08:00",
        category: "pill",
        color: "bg-blue-100 text-blue-700",
        active: true,
      },
      {
        userId: demoUser.id,
        name: "Vitamin D",
        dosage: "1000 IU",
        time: "09:00",
        category: "pill",
        color: "bg-yellow-100 text-yellow-700",
        active: true,
      },
      {
        userId: demoUser.id,
        name: "Lisinopril",
        dosage: "10mg",
        time: "20:00",
        category: "pill",
        color: "bg-purple-100 text-purple-700",
        active: true,
      },
      {
        userId: demoUser.id,
        name: "Metformin",
        dosage: "850mg",
        time: "12:00",
        category: "pill",
        color: "bg-green-100 text-green-700",
        active: true,
      },
    ];

    await db.insert(medications).values(demoMedications).onConflictDoNothing();
    console.log("Created demo medications");
  }

  console.log("Seeding complete!");
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .then(() => {
    process.exit(0);
  });
