import assert from "node:assert/strict"
import { mapCategory } from "./jobMapper"

const cases: Array<[string[], string]> = [
  [["driver"], "Logistics / Transportation"],
  [["delivery-driver"], "Logistics / Transportation"],
  [["warehouse", "operations"], "Logistics / Transportation"],
  [["manufacturing"], "Manufacturing / Operations"],
  [["hospitality"], "Hospitality / Food Services"],
  [["nursing"], "Healthcare / Medical"],
  [["education"], "Education / Training"],
  [["legal"], "Legal / Compliance"],
  [["administration"], "Admin / Office Support"],
  [["customer-support"], "Customer Support"],
  [["retail"], "Sales / Retail"],
  [["software-engineering"], "IT / Software"],
  [["unknown-category"], "Other / General"],
  [[], "Other / General"],
]
for (const [input, expected] of cases) {
  assert.equal(mapCategory(input), expected, `mapCategory(${JSON.stringify(input)})`)
}
// A relevant later category must not be discarded just because the first is unknown.
assert.equal(mapCategory(["miscellaneous", "delivery"]), "Logistics / Transportation")
console.log(`jobMapper: ${cases.length + 1} assertions passed`)
