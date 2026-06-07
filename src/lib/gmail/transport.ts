import nodemailer from "nodemailer";
import { verifySmtpCredentials } from "./verify-smtp";

export function createGmailTransport(auth: { user: string; pass: string }) {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: auth.user,
      pass: auth.pass.replace(/\s/g, ""),
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 15_000,
    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: process.env.NODE_ENV === "production",
    },
  });
}

export { verifySmtpCredentials };
