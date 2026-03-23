import type { InteractionRisk } from "./types"

export type DrugInteractionRule = {
  pairKey: string
  riskLevel: InteractionRisk
  note: string
}

export const DRUG_INTERACTION_RULES: DrugInteractionRule[] = [
  // ==================== CARDIOVASCULAR ====================
  {
    pairKey: "warfarin+aspirin",
    riskLevel: "high",
    note: "MAJOR: Significantly increased bleeding risk. Avoid combination.",
  },
  {
    pairKey: "warfarin+ibuprofen",
    riskLevel: "high",
    note: "MAJOR: NSAIDs increase warfarin effect. Avoid unless supervised.",
  },
  {
    pairKey: "warfarin+naproxen",
    riskLevel: "high",
    note: "MAJOR: NSAID increases bleeding risk with warfarin.",
  },
  {
    pairKey: "warfarin+amoxicillin",
    riskLevel: "high",
    note: "MAJOR: Antibiotic increases warfarin effectiveness.",
  },
  {
    pairKey: "warfarin+metronidazole",
    riskLevel: "high",
    note: "MAJOR: Antibiotic increases bleeding risk significantly.",
  },
  {
    pairKey: "lisinopril+potassium",
    riskLevel: "high",
    note: "MAJOR: ACE inhibitor + potassium risk hyperkalemia. Monitor K+ levels.",
  },
  {
    pairKey: "enalapril+spironolactone",
    riskLevel: "high",
    note: "MAJOR: ACE inhibitor + K-sparing diuretic risk hyperkalemia.",
  },
  {
    pairKey: "metoprolol+verapamil",
    riskLevel: "high",
    note: "MAJOR: Beta-blocker + calcium channel blocker risk cardiac conduction abnormalities.",
  },
  {
    pairKey: "aspirin+clopidogrel",
    riskLevel: "medium",
    note: "Moderate: Dual antiplatelet therapy increases bleeding risk. Monitor closely.",
  },
  {
    pairKey: "simvastatin+erythromycin",
    riskLevel: "high",
    note: "MAJOR: Macrolide inhibits statin metabolism, increases myopathy/rhabdomyolysis risk.",
  },
  {
    pairKey: "atorvastatin+clarithromycin",
    riskLevel: "medium",
    note: "Moderate: Antibiotic increases statin levels. Monitor for muscle pain.",
  },
  
  // ==================== ANTIBIOTICS ====================
  {
    pairKey: "amoxicillin+methotrexate",
    riskLevel: "high",
    note: "MAJOR: Antibiotic may increase methotrexate toxicity.",
  },
  {
    pairKey: "ciprofloxacin+theophylline",
    riskLevel: "medium",
    note: "Moderate: Fluoroquinolone increases theophylline levels. Monitor for toxicity.",
  },
  {
    pairKey: "tetracycline+dairy",
    riskLevel: "medium",
    note: "Moderate: Dairy/calcium reduces tetracycline absorption. Separate by 2 hours.",
  },
  
  // ==================== PAIN/INFLAMMATION ====================
  {
    pairKey: "paracetamol+ibuprofen",
    riskLevel: "low",
    note: "Low risk when used carefully; monitor duration and dosage.",
  },
  {
    pairKey: "aspirin+ibuprofen",
    riskLevel: "medium",
    note: "Moderate: Combined NSAIDs increase GI & cardiovascular risks.",
  },
  {
    pairKey: "ibuprofen+naproxen",
    riskLevel: "high",
    note: "MAJOR: Dual NSAIDs significantly increase GI bleeding risk. Avoid combination.",
  },
  {
    pairKey: "diclofenac+ace-inhibitor",
    riskLevel: "high",
    note: "MAJOR: NSAID + ACE inhibitor risk acute kidney injury. Monitor renal function.",
  },
  {
    pairKey: "indomethacin+lisinopril",
    riskLevel: "high",
    note: "MAJOR: NSAID + ACE inhibitor increases renal risk significantly.",
  },
  
  // ==================== DIABETES ====================
  {
    pairKey: "metformin+contrast-dye",
    riskLevel: "high",
    note: "MAJOR: Metformin + contrast media risk acute kidney injury. Hold metformin 48h post-procedure.",
  },
  {
    pairKey: "metformin+cimetidine",
    riskLevel: "medium",
    note: "Moderate: H2 blocker may increase metformin levels. Monitor renal function.",
  },
  {
    pairKey: "sulfonylurea+alcohol",
    riskLevel: "medium",
    note: "Moderate: Alcohol may cause severe hypoglycemia with sulfonylureas like glibenclamide.",
  },
  
  // ==================== MENTAL HEALTH ====================
  {
    pairKey: "ssri+tramadol",
    riskLevel: "high",
    note: "MAJOR: Risk of serotonin syndrome. Symptoms: agitation, confusion, tremor, fever.",
  },
  {
    pairKey: "maoi+tyramine",
    riskLevel: "high",
    note: "MAJOR: MAOI + tyramine-rich foods/drugs risk hypertensive crisis.",
  },
  {
    pairKey: "lithium+nsaid",
    riskLevel: "high",
    note: "MAJOR: NSAIDs increase lithium levels, risk toxicity. Monitor lithium levels closely.",
  },
  {
    pairKey: "lithium+diuretic",
    riskLevel: "high",
    note: "MAJOR: Diuretics increase lithium renal reabsorption, risk toxicity.",
  },
  {
    pairKey: "fluoxetine+tramadol",
    riskLevel: "high",
    note: "MAJOR: Risk of serotonin syndrome with tramadol.",
  },
  
  // ==================== GASTROINTESTINAL ====================
  {
    pairKey: "metoclopramide+domperidone",
    riskLevel: "low",
    note: "Low risk; minimal additional benefit. Use one agent.",
  },
  {
    pairKey: "omeprazole+clopidogrel",
    riskLevel: "medium",
    note: "Moderate: PPI reduces clopidogrel effectiveness. Use pantoprazole if needed.",
  },
  
  // ==================== RESPIRATORY ====================
  {
    pairKey: "theophylline+erythromycin",
    riskLevel: "medium",
    note: "Moderate: Macrolide increases theophylline levels. Monitor theophylline concentration.",
  },
  
  // ==================== DRUG ALLERGY INTERACTIONS ====================
  {
    pairKey: "penicillin+cephalosporin",
    riskLevel: "medium",
    note: "Cross-reactivity: ~1-3% risk if penicillin-allergic. Use with caution or avoid.",
  },
  
  // ==================== COMMON OTC COMBINATIONS ====================
  {
    pairKey: "acetaminophen+aspirin",
    riskLevel: "low",
    note: "Low risk when used correctly; avoid exceeding max daily doses.",
  },
  {
    pairKey: "pseudoephedrine+caffeine",
    riskLevel: "low",
    note: "Low risk; may increase stimulant effects. Monitor for tremor/anxiety.",
  },
]

export const DRUG_RULES_MAP = new Map(DRUG_INTERACTION_RULES.map((rule) => [rule.pairKey, rule]))

export function toPairKey(a: string, b: string): string {
  return [a.trim().toLowerCase(), b.trim().toLowerCase()].sort().join("+")
}
