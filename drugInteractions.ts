/**
 * Drug-Drug Interaction Checker
 * Checks for potential interactions between medications using public databases
 */

interface InteractionResult {
  severity: "minor" | "moderate" | "major";
  description: string;
  interactingDrugs: string[];
}

// Hardcoded interaction database for common medications
// In production, this would integrate with OpenFDA, RxNorm, or similar APIs
const INTERACTION_DATABASE: Record<string, Array<{ drug: string; severity: string; description: string }>> = {
  "warfarin": [
    { drug: "aspirin", severity: "major", description: "Increased risk of bleeding. Warfarin and aspirin together significantly increase bleeding risk." },
    { drug: "ibuprofen", severity: "major", description: "NSAIDs increase warfarin effect, raising bleeding risk." },
    { drug: "naproxen", severity: "major", description: "NSAIDs increase warfarin effect, raising bleeding risk." },
  ],
  "aspirin": [
    { drug: "warfarin", severity: "major", description: "Increased risk of bleeding when combined with blood thinners." },
    { drug: "ibuprofen", severity: "moderate", description: "Both NSAIDs - increased GI bleeding risk." },
    { drug: "naproxen", severity: "moderate", description: "Both NSAIDs - increased GI bleeding risk." },
    { drug: "clopidogrel", severity: "major", description: "Dual antiplatelet therapy increases bleeding risk." },
  ],
  "ibuprofen": [
    { drug: "aspirin", severity: "moderate", description: "Both NSAIDs - increased GI bleeding risk and reduced cardioprotective effect." },
    { drug: "naproxen", severity: "moderate", description: "Concurrent NSAIDs increase GI bleeding risk." },
    { drug: "warfarin", severity: "major", description: "NSAIDs reduce warfarin metabolism, increasing bleeding risk." },
    { drug: "lisinopril", severity: "moderate", description: "NSAIDs may reduce antihypertensive effect." },
  ],
  "naproxen": [
    { drug: "aspirin", severity: "moderate", description: "Concurrent NSAIDs increase GI bleeding risk." },
    { drug: "ibuprofen", severity: "moderate", description: "Concurrent NSAIDs increase GI bleeding risk." },
    { drug: "warfarin", severity: "major", description: "NSAIDs increase warfarin effect and bleeding risk." },
  ],
  "clopidogrel": [
    { drug: "aspirin", severity: "major", description: "Dual antiplatelet therapy - monitor for increased bleeding." },
    { drug: "warfarin", severity: "major", description: "Triple therapy significantly increases bleeding risk." },
  ],
  "metformin": [
    { drug: "contrast dye", severity: "major", description: "Risk of lactic acidosis and renal failure." },
    { drug: "alcohol", severity: "moderate", description: "Increased risk of lactic acidosis." },
  ],
  "lisinopril": [
    { drug: "potassium", severity: "major", description: "ACE inhibitors increase potassium levels - hyperkalemia risk." },
    { drug: "ibuprofen", severity: "moderate", description: "NSAIDs may reduce antihypertensive effect and increase renal effects." },
  ],
  "simvastatin": [
    { drug: "grapefruit juice", severity: "major", description: "Grapefruit inhibits statin metabolism, increasing statin levels." },
    { drug: "gemfibrozil", severity: "major", description: "Increased myopathy and rhabdomyolysis risk." },
  ],
  "methotrexate": [
    { drug: "ibuprofen", severity: "major", description: "NSAIDs reduce methotrexate clearance, increasing toxicity." },
    { drug: "trimethoprim", severity: "major", description: "Increased methotrexate toxicity." },
  ],
  "digoxin": [
    { drug: "verapamil", severity: "major", description: "Increased digoxin levels, risk of toxicity." },
    { drug: "amiodarone", severity: "major", description: "Increased digoxin levels, risk of toxicity." },
  ],
};

/**
 * Normalize drug name for comparison
 */
function normalizeDrugName(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, " ");
}

/**
 * Find interactions for a single drug against a list of other drugs
 */
export function findInteractions(
  newDrug: string,
  existingDrugs: string[]
): InteractionResult[] {
  const normalizedNewDrug = normalizeDrugName(newDrug);
  const interactions: InteractionResult[] = [];
  const seenCombinations = new Set<string>();

  // Check if new drug has known interactions
  for (const [knownDrug, interactionsList] of Object.entries(INTERACTION_DATABASE)) {
    if (normalizeDrugName(knownDrug) === normalizedNewDrug) {
      // Found the new drug, check against existing drugs
      for (const existingDrug of existingDrugs) {
        const normalizedExisting = normalizeDrugName(existingDrug);
        
        for (const interaction of interactionsList) {
          if (normalizeDrugName(interaction.drug) === normalizedExisting) {
            const key = [normalizedNewDrug, normalizedExisting].sort().join("|");
            
            if (!seenCombinations.has(key)) {
              seenCombinations.add(key);
              interactions.push({
                severity: (interaction.severity as "minor" | "moderate" | "major"),
                description: interaction.description,
                interactingDrugs: [newDrug, existingDrug],
              });
            }
          }
        }
      }
      break;
    }
  }

  // Also check the reverse (if existing drugs are in the database)
  for (const existingDrug of existingDrugs) {
    const normalizedExisting = normalizeDrugName(existingDrug);
    
    for (const [knownDrug, interactionsList] of Object.entries(INTERACTION_DATABASE)) {
      if (normalizeDrugName(knownDrug) === normalizedExisting) {
        for (const interaction of interactionsList) {
          if (normalizeDrugName(interaction.drug) === normalizedNewDrug) {
            const key = [normalizedNewDrug, normalizedExisting].sort().join("|");
            
            if (!seenCombinations.has(key)) {
              seenCombinations.add(key);
              interactions.push({
                severity: (interaction.severity as "minor" | "moderate" | "major"),
                description: interaction.description,
                interactingDrugs: [newDrug, existingDrug],
              });
            }
          }
        }
        break;
      }
    }
  }

  return interactions;
}

/**
 * Get severity color for UI
 */
export function getSeverityColor(severity: string): string {
  switch (severity) {
    case "major":
      return "bg-red-100 border-red-300 text-red-800";
    case "moderate":
      return "bg-orange-100 border-orange-300 text-orange-800";
    case "minor":
      return "bg-yellow-100 border-yellow-300 text-yellow-800";
    default:
      return "bg-gray-100 border-gray-300 text-gray-800";
  }
}

/**
 * Get severity badge icon
 */
export function getSeverityIcon(severity: string): string {
  switch (severity) {
    case "major":
      return "🔴";
    case "moderate":
      return "🟠";
    case "minor":
      return "🟡";
    default:
      return "⚪";
  }
}
