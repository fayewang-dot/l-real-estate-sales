import { parseOfferText } from "../src/lib/offer-pdf-extract.ts";
import {
  MARVIN_PAYMENT_COMPACT,
  MARVIN_PAYMENT_PAGE7,
  MARVIN_PURCHASER_SNIPPET,
} from "../src/lib/offer-pdf-extract.fixtures.ts";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const text = `${MARVIN_PURCHASER_SNIPPET}\n${MARVIN_PAYMENT_COMPACT}`;
const rDefault = parseOfferText(text);
assert(rDefault.selectedColumn === 4, `default column ${rDefault.selectedColumn}`);
const r = parseOfferText(text, 3);

assert(r.purchaserName === "Treasure Property Investments Pty Ltd", "purchaser");
assert(r.purchasePrice === "$320,000", `price ${r.purchasePrice}`);
assert(r.depositTotal === "$10,000", `deposit total ${r.depositTotal}`);
assert(r.depositPaid === "$0", `paid ${r.depositPaid}`);
assert(r.depositDueAmount === "$10,000", `due amt ${r.depositDueAmount}`);
assert(r.depositDueDate === "24/04/2026", `due date ${r.depositDueDate}`);
assert(r.settlementDateIso === "2026-06-03", `settlement ${r.settlementDateIso}`);
assert(r.loanApprovalDateIso === "", "loan empty");
assert(r.extractionConfidence === "high", "confidence");
assert(
  r.depositAmountDisplay.includes("Due 24/04/2026"),
  "deposit display"
);

const inferred = parseOfferText(
  `${MARVIN_PURCHASER_SNIPPET}\n${MARVIN_PAYMENT_COMPACT.replace(/\$ 10,000 no later than/g, "no later than")}`,
  3
);
assert(inferred.depositTotal === "$10,000", "inferred deposit from price-balance");

const page7 = `${MARVIN_PURCHASER_SNIPPET}\n${MARVIN_PAYMENT_PAGE7}`;
const p7 = parseOfferText(page7, 3);
assert(p7.purchasePrice === "$320,000", `page7 price ${p7.purchasePrice}`);
assert(p7.depositTotal === "$10,000", `page7 deposit ${p7.depositTotal}`);
assert(p7.depositPaid === "$0", `page7 paid ${p7.depositPaid}`);
assert(p7.depositDueAmount === "$10,000", `page7 balance ${p7.depositDueAmount}`);
assert(p7.depositDueDate === "24/04/2026", `page7 due ${p7.depositDueDate}`);
assert(p7.settlementDateIso === "2026-06-03", `page7 settlement ${p7.settlementDateIso}`);
assert(p7.extractionConfidence === "high", "page7 confidence");

console.log("offer-pdf-extract: OK", {
  column: r.selectedColumn,
  price: r.purchasePrice,
  deposit: r.depositAmountDisplay,
  settlement: r.settlementDateIso,
});
