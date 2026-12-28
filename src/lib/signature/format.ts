export interface EmailSignature {
  email: string;
  name: string;
  phone: string;
  signOff: string;
}
export const SIGNATURE_LOGO = "/logo/email-signature.png";

export function defaultSignature(email: string): EmailSignature {
  const name = email === "faye@lreproperty.com.au" ? "Faye Wang" :
    email.split("@")[0].split(/[._-]/).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" ");
  return { email, name, phone: "", signOff: "Kind regards," };
}

/** Only remove exact known trailing signatures from the original templates; leave unrelated content intact. */
export function stripLegacySignature(body: string): string {
  return body.split(/(\r?\n\r?\n---\r?\n\r?\n)/).map((part,index) => index % 2 ? part : part.trimEnd().replace(/(?:^|\n)(?:(?:Kind regards,|最诚挚的问候，|此致|谢谢，)\s*\n)?(?:Faye Wang|王菲（Faye Wang）)\s*\n(?:Sales Consultant\s*\n)?L Real Estate\s*$/i, "").trimEnd()).join("");
}

/** Display branding only; never change the underlying mailbox account or OAuth identity. */
export function signatureDisplayEmail(email: string): string {
  return email.replace(/@lreproperty\.com\.au$/i, "@Lreproperty.com.au");
}

export function signatureText(signature: EmailSignature): string {
  return [signature.signOff, signature.name, signature.phone, signatureDisplayEmail(signature.email), "L Real Estate"].filter(Boolean).join("\n");
}

function escapeHtml(value: string): string {
  return value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
}

export function signatureHtml(body: string, signature: EmailSignature, logoCid: string): string {
  return '<div style="font-family:Arial,sans-serif;font-size:14px;color:#222;line-height:1.5">' +
    escapeHtml(stripLegacySignature(body)).replace(/\r?\n/g,"<br>") +
    '<br><br>' + escapeHtml(signature.signOff) + '<br><strong>' + escapeHtml(signature.name) + '</strong>' +
    (signature.phone ? '<br>' + escapeHtml(signature.phone) : '') +
    '<br>' + escapeHtml(signatureDisplayEmail(signature.email)) + '<br>L Real Estate<br>' +
    '<img src="cid:' + escapeHtml(logoCid) + '" width="96" height="79" alt="L Real Estate logo" style="margin-top:8px;display:block;width:96px;height:auto"></div>';
}

/** Signature fields are plain text, single-line and length limited. Email is never supplied by the client. */
export function validateSignatureFields(input: unknown): { name: string; phone: string; signOff: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Invalid signature");
  const value = input as Record<string, unknown>;
  if (Object.keys(value).some(k=>!["name","phone","signOff"].includes(k))) throw Error("Unsupported signature field");
  function field(key: string, max: number, required = false) {
    const raw = value[key];
    if (typeof raw !== "string" || /[\u0000-\u001f\u007f]/.test(raw) || raw.trim().length > max || (required && !raw.trim())) throw Error("Invalid "+key);
    return raw.trim();
  }
  return { name:field("name",100,true),phone:field("phone",50),signOff:field("signOff",100,true) };
}
