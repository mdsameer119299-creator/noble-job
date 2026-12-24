/**
 * jobMapper.ts — source job taxonomy → Noble Job category labels.
 *
 * Consider every category supplied by the source (not just the first one),
 * and map common non-IT occupations explicitly so service, operations,
 * logistics and professional roles are not silently labelled as IT.
 */

const CATEGORY_RULES: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /security guard|security officer/, label: "Security Guard" },
  { pattern: /delivery boy|delivery rider|courier|last mile|\bdelivery\b/, label: "Delivery Boy" },
  { pattern: /driver|driving/, label: "Driver" },
  { pattern: /warehouse|inventory|dispatch|loader|packing/, label: "Warehouse Staff" },
  { pattern: /logistics|supply chain|transport|fleet|shipping/, label: "Logistics / Delivery" },
  { pattern: /housekeep|maid|cleaning/, label: "Housekeeping" },
  { pattern: /chef|cook/, label: "Cook" },
  { pattern: /hospitality|hotel|restaurant|food service|tourism|travel/, label: "Hospitality / Food Services" },
  { pattern: /electrician/, label: "Electrician" },
  { pattern: /plumb/, label: "Plumber" },
  { pattern: /carpenter/, label: "Carpenter" },
  { pattern: /welder/, label: "Welder" },
  { pattern: /mechanic|maintenance technician/, label: "Mechanic" },
  { pattern: /factory worker|factory|production|manufactur|assembly|industrial/, label: "Factory Worker" },
  { pattern: /helper|general labour|laborer|labourer/, label: "Helper" },
  { pattern: /office boy|office assistant|office attendant/, label: "Office Boy" },
  { pattern: /shop assistant|store associate/, label: "Shop Assistant" },
  { pattern: /reception|front desk/, label: "Receptionist" },
  { pattern: /telecaller|call cent|contact cent/, label: "Telecaller" },
  { pattern: /cashier/, label: "Cashier" },
  { pattern: /retail|shop assistant|store associate|merchandis/, label: "Retail / Sales" },
  { pattern: /nurs|clinical|medical|pharma|pharmacy|dental|caregiver|healthcare|lab technician/, label: "Healthcare" },
  { pattern: /education|teach|teacher|tutor|training|academic|school|university|instructor/, label: "Teaching / Education" },
  { pattern: /legal|lawyer|attorney|compliance|paralegal|regulatory/, label: "Legal / Compliance" },
  { pattern: /human resources|\bhr\b|recruit|people|talent/, label: "HR / Recruitment" },
  { pattern: /finance|account|banking|bookkeep|audit|taxation/, label: "Finance / Accounts" },
  { pattern: /admin|administration|office|clerical|secretary|back office/, label: "Operations" },
  { pattern: /customer support|customer service|customer success|helpdesk/, label: "Customer Support" },
  { pattern: /sales|business development|\bbiz ?dev\b/, label: "Sales / Marketing" },
  { pattern: /market|growth|seo|brand|public relations/, label: "Sales / Marketing" },
  { pattern: /design|ux|ui|graphic|creative|illustrat|animation/, label: "Design / Creative" },
  { pattern: /content|writ|copy|editor|journal|translation/, label: "Content Writing" },
  { pattern: /data|analyst|machine learning|\bml\b|\bai\b|research/, label: "Data / Analytics" },
  { pattern: /product management|product manager/, label: "Product Management" },
  { pattern: /devops|infra|cloud|sre|platform|site reliability/, label: "DevOps / Cloud" },
  { pattern: /security|cyber/, label: "Cybersecurity" },
  { pattern: /engineer|developer|software|programming|information technology/, label: "IT / Software" },
  { pattern: /consult/, label: "Consulting" },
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
