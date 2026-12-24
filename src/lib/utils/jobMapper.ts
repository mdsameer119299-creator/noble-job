/**
 * jobMapper.ts — source job taxonomy → Noble Job category labels.
 *
 * Consider every category supplied by the source (not just the first one),
 * and map common non-IT occupations explicitly so service, operations,
 * logistics and professional roles are not silently labelled as IT.
 */

const CATEGORY_RULES: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /driver|driving|delivery|courier|transport|fleet|logistics|supply chain|warehouse|shipping/, label: "Logistics / Transportation" },
  { pattern: /manufactur|production|factory|assembly|quality control|maintenance|industrial|technician|mechanic/, label: "Manufacturing / Operations" },
  { pattern: /hospitality|hotel|restaurant|food service|chef|cook|housekeep|tourism|travel/, label: "Hospitality / Food Services" },
  { pattern: /health|medical|nurs|clinical|pharma|pharmacy|dental|caregiver|healthcare/, label: "Healthcare / Medical" },
  { pattern: /education|teach|teacher|tutor|training|academic|school|university|instructor/, label: "Education / Training" },
  { pattern: /legal|lawyer|attorney|compliance|paralegal|regulatory/, label: "Legal / Compliance" },
  { pattern: /human resources|\bhr\b|recruit|people|talent/, label: "HR / Recruitment" },
  { pattern: /finance|account|banking|bookkeep|audit|taxation/, label: "Finance / Accounts" },
  { pattern: /admin|administration|office|clerical|secretary|reception|back office/, label: "Admin / Office Support" },
  { pattern: /customer support|customer service|customer success|call cent|helpdesk|contact cent/, label: "Customer Support" },
  { pattern: /sales|business development|\bbiz ?dev\b|retail|merchandis|cashier|store associate/, label: "Sales / Retail" },
  { pattern: /market|growth|seo|brand|public relations|\bpr\b/, label: "Sales / Marketing" },
  { pattern: /design|ux|ui|graphic|creative|illustrat|animation/, label: "Design / Creative" },
  { pattern: /content|writ|copy|editor|journal|translation/, label: "Content / Communications" },
  { pattern: /data|analyst|machine learning|\bml\b|\bai\b|research/, label: "Data / Analytics" },
  { pattern: /product management|product manager/, label: "Product Management" },
  { pattern: /devops|infra|cloud|sre|platform|site reliability/, label: "DevOps / Cloud" },
  { pattern: /security|cyber/, label: "Cybersecurity" },
  { pattern: /engineer|developer|software|programming|it |information technology/, label: "IT / Software" },
]

export function mapCategory(categories?: string[]): string {
  const combined = (categories ?? [])
    .filter((value): value is string => typeof value === "string")
    .map(value => value.toLowerCase().replace(/[-_/]+/g, " "))
    .join(" ")
    .trim()
  if (!combined) return "Other / General"

  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(combined)) return rule.label
  }
  return "Other / General"
}

export function mapSeniority(seniority?: string[]): string {
  if (!seniority?.length) return "Any Experience"
  const v = seniority[0]
  if (v.includes("Entry") || v.includes("Junior"))          return "Fresher / 0-2 Yrs"
  if (v.includes("Mid"))                                     return "2-5 Yrs"
  if (v.includes("Senior"))                                  return "5+ Yrs"
  if (v.includes("Lead") || v.includes("Principal"))         return "8+ Yrs"
  if (v.includes("Executive") || v.includes("Director"))     return "Leadership"
  if (v.includes("Intern"))                                   return "Fresher / Intern"
  return v
}

const COLOR_PALETTE = [
  "#1847d4","#7c3aed","#059669","#f97316",
  "#dc2626","#0e7490","#a855f7","#16a34a",
]

export function colorForCompany(name: string): string {
  if (!name) return COLOR_PALETTE[0]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLOR_PALETTE[Math.abs(hash) % COLOR_PALETTE.length]
}
