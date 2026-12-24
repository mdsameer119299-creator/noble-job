import assert from "node:assert/strict"
import { mapCategory } from "./jobMapper"

const cases: Array<[string[], string]> = [
  [["driver"], "Driver"],
  [["delivery-driver"], "Delivery Boy"],
  [["warehouse", "operations"], "Warehouse Staff"],
  [["manufacturing"], "Factory Worker"],
  [["hospitality"], "Hospitality / Food Services"],
  [["nursing"], "Healthcare"],
  [["education"], "Teaching / Education"],
  [["legal"], "Legal / Compliance"],
  [["administration"], "Operations"],
  [["office-boy"], "Office Boy"],
  [["shop-assistant"], "Shop Assistant"],
  [["security-guard"], "Security Guard"],
  [["data-entry"], "Data / Analytics"],
  [["customer-support"], "Customer Support"],
  [["retail"], "Retail / Sales"],
  [["software-engineering"], "IT / Software"],
  [["unknown-category"], "Other / General"],
  [[], "Other / General"],
]
for (const [input, expected] of cases) {
  assert.equal(mapCategory(input), expected, `mapCategory(${JSON.stringify(input)})`)
}
// A relevant later category must not be discarded just because the first is unknown.
assert.equal(mapCategory(["miscellaneous", "delivery"]), "Delivery Boy")
console.log(`jobMapper: ${cases.length + 1} assertions passed`)
