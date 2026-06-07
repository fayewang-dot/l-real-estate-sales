/**
 * Verify production Gmail + send a test email per workflow template kind.
 * Usage: node scripts/verify-production-gmail.mjs [baseUrl]
 */
import {
  DEFAULT_AD_FEE_TEMPLATE,
  DEFAULT_ACCOUNTANT_DEPOSIT_RECEIPT_TEMPLATE,
  DEFAULT_ACCOUNTANT_DEPOSIT_TEMPLATE,
  DEFAULT_DEPOSIT_PAYMENT_TEMPLATE,
  DEFAULT_OFFER_INSTRUCTION_TEMPLATE,
  DEFAULT_OFFER_SIGNED_DEPOSIT_TEMPLATE,
  DEFAULT_PRE_SETTLEMENT_TEMPLATE,
  DEFAULT_SOLD_UPDATE_TEMPLATE,
  DEFAULT_VENDOR_BANK_TEMPLATE,
  buildEmailDraft,
  placeholdersFromListing,
} from "../src/lib/email-template.ts";

const base =
  process.argv[2]?.replace(/\/$/, "") ??
  "https://listings.lrealestate.com.au";

const email = process.env.PORTAL_LOGIN_EMAIL ?? "faye.wang@lrealestate.com.au";
const password = process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD;
const testTo = "faye51927991@gmail.com";

if (!password) {
  console.error("Set PORTAL_LOGIN_PASSWORD");
  process.exit(1);
}

const sampleListing = {
  id: "test",
  owner: "faye",
  propertyAddress: "Street: d1112/15 Doepel Way, Docklands Victoria 3008",
  apartmentNumber: "1112",
  vendorName: "Chonghe WANG",
  vendorEmail: "faye51927991@gmail.com",
  vendorPhone: "0450983698",
  vendorSolicitor: "",
  buyerName: "Treasure Property Investments Pty Ltd",
  buyerEmail: testTo,
  purchasePrice: "$320,000",
  advertisingFee: "$2,500.00 including GST",
  depositAmount:
    "Total deposit $10,000 | Paid $0 | Balance due $10,000 | Due 24/04/2026",
  settlementDate: "2026-06-03",
  unconditionalDate: "",
  commission: "2.20% including GST",
  offerInstructionSentTo: "",
  offerInstructionSentAt: "",
  offerInstructionNotes: "",
  offerSignedEmailSentTo: "",
  offerSignedEmailSentAt: "",
  offerSignedEmailNotes: "",
  depositPaymentEmailSentTo: "",
  depositPaymentEmailSentAt: "",
  depositPaymentEmailNotes: "",
  accountantDepositReceiptEmailSentTo: "",
  accountantDepositReceiptEmailSentAt: "",
  accountantDepositReceiptEmailNotes: "",
  soldUpdateEmailSentTo: "",
  soldUpdateEmailSentAt: "",
  soldUpdateEmailNotes: "",
  preSettlementEmailSentTo: "",
  preSettlementEmailSentAt: "",
  preSettlementEmailNotes: "",
  vendorBankEmailSentTo: "",
  vendorBankEmailSentAt: "",
  vendorBankEmailNotes: "",
  accountantDepositEmailSentTo: "",
  accountantDepositEmailSentAt: "",
  accountantDepositEmailNotes: "",
  lifecycleStatus: "conditional_sold",
  lifecycleStatusManual: false,
  archivedAt: "",
  completedStages: [],
  auditTrail: [],
  createdAt: "",
  updatedAt: "",
};

const STEPS = [
  { step: 3, kind: "ad-fee", template: DEFAULT_AD_FEE_TEMPLATE },
  { step: 6, kind: "offer-instruction", template: DEFAULT_OFFER_INSTRUCTION_TEMPLATE },
  { step: 7, kind: "offer-signed-deposit", template: DEFAULT_OFFER_SIGNED_DEPOSIT_TEMPLATE },
  { step: 8, kind: "deposit-payment", template: DEFAULT_DEPOSIT_PAYMENT_TEMPLATE },
  { step: 8, kind: "accountant-deposit-receipt", template: DEFAULT_ACCOUNTANT_DEPOSIT_RECEIPT_TEMPLATE },
  { step: 10, kind: "sold-update", template: DEFAULT_SOLD_UPDATE_TEMPLATE },
  { step: 11, kind: "pre-settlement", template: DEFAULT_PRE_SETTLEMENT_TEMPLATE },
  { step: 12, kind: "vendor-bank", template: DEFAULT_VENDOR_BANK_TEMPLATE },
  { step: 14, kind: "accountant-deposit", template: DEFAULT_ACCOUNTANT_DEPOSIT_TEMPLATE },
];

async function login() {
  const res = await fetch(`${base}/api/auth/portal/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed ${res.status}`);
  const cookies = res.headers.getSetCookie?.() ?? [];
  return cookies.map((c) => c.split(";")[0]).join("; ");
}

async function getJson(path, cookie) {
  const res = await fetch(`${base}${path}`, { headers: { Cookie: cookie } });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

async function main() {
  console.log("Target:", base);
  const cookie = await login();
  console.log("Login OK");

  const status = await getJson("/api/gmail/status", cookie);
  console.log("\n/api/gmail/status:", JSON.stringify(status.data, null, 2));

  if (!status.data?.canSend) {
    console.error("\nGmail canSend is false — fix credentials before send tests.");
    process.exit(1);
  }

  console.log("\n(Skip slow /api/gmail/test verify — sending directly)");

  const placeholders = placeholdersFromListing(sampleListing);
  const results = [];

  for (const { step, kind, template } of STEPS) {
    const draft = buildEmailDraft(template, placeholders);
    if (!draft.subject.trim() || !draft.bodyPlain.trim()) {
      results.push({ step, kind, ok: false, error: "Empty subject/body" });
      continue;
    }

    const res = await fetch(`${base}/api/gmail/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        to: testTo,
        subject: `[TEST Step ${step} ${kind}] ${draft.subject}`,
        body: draft.bodyPlain,
        reviewed: true,
      }),
    });
    const data = await res.json();
    results.push({
      step,
      kind,
      ok: res.ok,
      status: res.status,
      error: data.error,
    });
    await new Promise((r) => setTimeout(r, 800));
  }

  console.log("\n--- Send results ---");
  for (const r of results) {
    console.log(
      r.ok ? "OK" : "FAIL",
      `Step ${r.step} ${r.kind}`,
      r.error ?? ""
    );
  }

  const failed = results.filter((r) => !r.ok);
  process.exit(failed.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
