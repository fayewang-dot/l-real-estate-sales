import { NextRequest, NextResponse } from "next/server";
import { writeEnvLocal } from "@/lib/gmail/env-file";
import { getSmtpConfig } from "@/lib/gmail/config";
import { writeVolumeSmtp, clearVolumeSmtp } from "@/lib/gmail/smtp-storage";
import { verifySmtpCredentials } from "@/lib/gmail/verify-smtp";

export async function POST(request: NextRequest) {
  let body: { email?: string; appPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim();
  const appPassword = body.appPassword?.replace(/\s/g, "").trim();

  if (!email || !appPassword) {
    return NextResponse.json(
      { error: "请填写 Gmail 邮箱和应用专用密码" },
      { status: 400 }
    );
  }

  if (appPassword.length < 16) {
    return NextResponse.json(
      { error: "应用专用密码应为 16 位（Google 显示为 4 组字符）" },
      { status: 400 }
    );
  }

  writeEnvLocal({
    GMAIL_USER: email,
    GMAIL_APP_PASSWORD: appPassword,
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
  });
  writeVolumeSmtp({ user: email, appPassword });

  const verify = await verifySmtpCredentials(email, appPassword);
  if (!verify.ok) {
    return NextResponse.json(
      {
        error: verify.error ?? "Connection failed",
        hint: verify.hint,
      },
      { status: 400 }
    );
  }

  const config = getSmtpConfig();
  return NextResponse.json({
    ok: true,
    email: config?.user ?? email,
    message: "Gmail 已连接，可以直接在 listing 页面发送邮件。",
  });
}

export async function DELETE() {
  writeEnvLocal({
    GMAIL_USER: "",
    GMAIL_APP_PASSWORD: "",
  });
  clearVolumeSmtp();
  return NextResponse.json({ ok: true });
}
