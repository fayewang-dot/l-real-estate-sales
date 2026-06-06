import type { EmailTemplate } from "@/types/listing";

import {
  DEFAULT_AD_FEE_TEMPLATE,
  DEFAULT_ACCOUNTANT_DEPOSIT_TEMPLATE,
  DEFAULT_DEPOSIT_PAYMENT_TEMPLATE,
  DEFAULT_OFFER_INSTRUCTION_TEMPLATE,
  DEFAULT_OFFER_SIGNED_DEPOSIT_TEMPLATE,
  DEFAULT_PRE_SETTLEMENT_TEMPLATE,
  DEFAULT_SOLD_UPDATE_TEMPLATE,
  DEFAULT_VENDOR_BANK_TEMPLATE,
} from "@/lib/email-template";

export type WorkflowEmailKind =
  | "ad-fee"
  | "offer-instruction"
  | "offer-signed-deposit"
  | "deposit-payment"
  | "sold-update"
  | "pre-settlement"
  | "vendor-bank"
  | "accountant-deposit";

const TEMPLATE_KEYS: Record<WorkflowEmailKind, string> = {
  "ad-fee": "sales-os-email-template-v2",
  "offer-instruction": "sales-os-email-template-offer-instruction-v2",
  "offer-signed-deposit": "sales-os-email-template-offer-signed-deposit",
  "deposit-payment": "sales-os-email-template-deposit-payment",
  "sold-update": "sales-os-email-template-sold-update",
  "pre-settlement": "sales-os-email-template-pre-settlement",
  "vendor-bank": "sales-os-email-template-vendor-bank",
  "accountant-deposit": "sales-os-email-template-accountant-deposit",
};

const DEFAULTS: Record<WorkflowEmailKind, EmailTemplate> = {
  "ad-fee": DEFAULT_AD_FEE_TEMPLATE,
  "offer-instruction": DEFAULT_OFFER_INSTRUCTION_TEMPLATE,
  "offer-signed-deposit": DEFAULT_OFFER_SIGNED_DEPOSIT_TEMPLATE,
  "deposit-payment": DEFAULT_DEPOSIT_PAYMENT_TEMPLATE,
  "sold-update": DEFAULT_SOLD_UPDATE_TEMPLATE,
  "pre-settlement": DEFAULT_PRE_SETTLEMENT_TEMPLATE,
  "vendor-bank": DEFAULT_VENDOR_BANK_TEMPLATE,
  "accountant-deposit": DEFAULT_ACCOUNTANT_DEPOSIT_TEMPLATE,
};

/** Templates edited on /templates with bilingual EN + 中文 body */
export const BILINGUAL_EMAIL_KINDS = new Set<WorkflowEmailKind>([
  "ad-fee",
  "sold-update",
  "pre-settlement",
  "vendor-bank",
  "accountant-deposit",
]);

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function migrateAdFeeTemplate(t: EmailTemplate): EmailTemplate {
  const json = JSON.stringify(t);
  if (
    json.includes("confirming the sales campaign") ||
    json.includes("并确认本次销售推广计划") ||
    json.includes("Apartment Number + Your Name") ||
    json.includes("公寓号码 + 您的姓名")
  ) {
    return { ...DEFAULT_AD_FEE_TEMPLATE, name: t.name || DEFAULT_AD_FEE_TEMPLATE.name };
  }

  let next = { ...t };
  if (json.includes("王崇和")) {
    next = { ...next, bodyZh: next.bodyZh.replace(/王崇和/g, "王菲") };
  }
  if (next.bodyEn.startsWith("Dear Vendor")) {
    next = {
      ...next,
      bodyEn: next.bodyEn.replace(/^Dear Vendor/, "Dear {{vendor name}}"),
    };
  }
  if (next.bodyZh.includes("尊敬的房东")) {
    next = {
      ...next,
      bodyZh: next.bodyZh.replace(/尊敬的房东/g, "尊敬的{{vendor name}}"),
    };
  }
  return next;
}

function migrateOfferInstructionTemplate(t: EmailTemplate): EmailTemplate {
  const body = t.bodyEn?.trim() ?? "";
  const subject = t.subjectEn?.trim() ?? "";

  if (!body || !subject) {
    return {
      ...DEFAULT_OFFER_INSTRUCTION_TEMPLATE,
      name: t.name || DEFAULT_OFFER_INSTRUCTION_TEMPLATE.name,
    };
  }

  const usesBuyer =
    /\{\{buyerName\}\}/i.test(body) || /\{\{buyer name\}\}/i.test(body);
  const usesVendorGreeting = /Dear\s+\{\{vendor name\}\}/i.test(body);

  if (usesVendorGreeting || !usesBuyer) {
    return {
      ...DEFAULT_OFFER_INSTRUCTION_TEMPLATE,
      name: t.name || DEFAULT_OFFER_INSTRUCTION_TEMPLATE.name,
    };
  }

  return t;
}

export function loadEmailTemplate(
  kind: WorkflowEmailKind = "ad-fee"
): EmailTemplate {
  if (!isBrowser()) return DEFAULTS[kind];
  try {
    const raw = localStorage.getItem(TEMPLATE_KEYS[kind]);
    if (!raw) return DEFAULTS[kind];
    const parsed = JSON.parse(raw) as EmailTemplate;
    if (kind === "ad-fee") return migrateAdFeeTemplate(parsed);
    if (kind === "offer-instruction") return migrateOfferInstructionTemplate(parsed);
    return parsed;
  } catch {
    return DEFAULTS[kind];
  }
}

export function saveEmailTemplate(
  template: EmailTemplate,
  kind: WorkflowEmailKind = "ad-fee"
): void {
  if (!isBrowser()) return;
  localStorage.setItem(TEMPLATE_KEYS[kind], JSON.stringify(template));
}

export function resetEmailTemplate(
  kind: WorkflowEmailKind = "ad-fee"
): EmailTemplate {
  if (isBrowser()) {
    localStorage.removeItem(TEMPLATE_KEYS[kind]);
  }
  return DEFAULTS[kind];
}

export function getDefaultEmailTemplate(
  kind: WorkflowEmailKind
): EmailTemplate {
  return DEFAULTS[kind];
}

export function parseRecipientList(
  primaryEmail: string,
  additionalInput: string
): string[] {
  const parts = [primaryEmail, ...additionalInput.split(/[\n,;]+/)]
    .map((e) => e.trim())
    .filter(Boolean);
  return [...new Set(parts)];
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
