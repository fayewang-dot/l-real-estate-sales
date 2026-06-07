import nodemailer from "nodemailer";

export interface SmtpVerifyResult {
  ok: boolean;
  method?: string;
  error?: string;
  hint?: string;
}

function hintForError(message: string): string {
  if (/535|BadCredentials|Username and Password not accepted/i.test(message)) {
    return [
      "Google 拒绝了邮箱或应用专用密码。",
      "1) 在 https://myaccount.google.com/apppasswords 用 faye.wang@Lrealestate.com.au 登录后新建 16 位专用密码（不是登录密码）。",
      "2) 企业邮箱若无法创建专用密码，请联系 IT 开通，或改用下方「Google 登录连接」(OAuth)。",
      "3) 保存后点「测试连接」。",
    ].join("\n");
  }
  if (/certificate|UNABLE_TO_VERIFY/i.test(message)) {
    return "网络/证书问题：可换手机热点后重试，或联系 IT 检查公司网络。";
  }
  return "请检查网络，或改用 Google 登录连接 (OAuth)。";
}

export async function verifySmtpCredentials(
  user: string,
  pass: string
): Promise<SmtpVerifyResult> {
  const auth = { user: user.trim(), pass: pass.replace(/\s/g, "").trim() };
  const tls = {
    minVersion: "TLSv1.2" as const,
    rejectUnauthorized: process.env.NODE_ENV === "production",
  };

  const attempts: Array<{ method: string; options: Record<string, unknown> }> = [
    {
      method: "smtp.gmail.com:587 (STARTTLS)",
      options: {
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        requireTLS: true,
        auth,
        tls,
      },
    },
    {
      method: "smtp.gmail.com:465 (SSL)",
      options: {
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth,
        tls,
      },
    },
  ];

  const errors: string[] = [];

  for (const { method, options } of attempts) {
    const transport = nodemailer.createTransport({
      ...options,
      connectionTimeout: 12_000,
      greetingTimeout: 12_000,
      socketTimeout: 12_000,
    });
    try {
      await transport.verify();
      transport.close();
      return { ok: true, method };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${method}: ${message}`);
      transport.close();
    }
  }

  const error = errors.join(" | ");
  return { ok: false, error, hint: hintForError(error) };
}
