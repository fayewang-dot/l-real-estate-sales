import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { NextRequest, NextResponse } from "next/server";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { sendWorkflowEmail } from "@/lib/gmail/send-mail";

function normalizeRecipients(
  to: string | string[] | undefined
): string[] {
  if (!to) return [];
  const list = Array.isArray(to) ? to : to.split(/[\n,;]+/);
  return [...new Set(list.map((e) => e.trim()).filter(Boolean))];
}

export async function POST(request: NextRequest) {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  if (!getGoogleOAuthConfig()) {
    return NextResponse.json(
      {
        error:
          "Gmail not set up. Open Settings → Gmail and enter your Gmail + app password.",
      },
      { status: 503 }
    );
  }

  let body: {
    to?: string | string[];
    subject?: string;
    body?: string;
    reviewed?: boolean;
    from?: string;
    cc?: string | string[];
    bcc?: string | string[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body.reviewed !== true) {
    return NextResponse.json(
      { error: "Confirm review checkbox before sending" },
      { status: 400 }
    );
  }

  const recipients = normalizeRecipients(body.to);
  const cc = normalizeRecipients(body.cc);
  const bcc = normalizeRecipients(body.bcc);
  const from = body.from?.trim();
  const subject = body.subject?.trim();
  const text = body.body?.trim();

  if (recipients.length === 0 || !subject || !text) {
    return NextResponse.json(
      { error: "Missing recipients, subject, or body" },
      { status: 400 }
    );
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const invalid = [...recipients, ...cc, ...bcc, ...(from ? [from] : [])].filter((e) => !emailRegex.test(e));
  if (invalid.length > 0) {
    return NextResponse.json(
      { error: `Invalid email: ${invalid.join(", ")}` },
      { status: 400 }
    );
  }

  if (from && from.toLowerCase() !== session.email.toLowerCase()) return NextResponse.json({ error: "Sender must match your login mailbox" }, { status: 403 });

  try {
    const result = await sendWorkflowEmail({
      to: recipients,
      subject,
      body: text,
      from,
      cc,
      bcc,
    });
    return NextResponse.json({
      ok: true,
      messageId: result.messageId,
      mode: result.mode,
      sentTo: recipients,
    });
  } catch (err) {
    return NextResponse.json({ error: "Send failed. Verify your own Gmail connection and recipients." }, { status: 500 });
  }
}
