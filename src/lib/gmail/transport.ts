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
    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: process.env.NODE_ENV === "production",
    },
  });
}

export { verifySmtpCredentials };
