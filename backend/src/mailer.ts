import "dotenv/config";
import nodemailer from "nodemailer";

const mailer = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
});

export async function sendVerificationEmail(to: string, link: string) {
  await mailer.sendMail({
    from: "YKtrade <no-reply@yktrade.local>",
    to,
    subject: "Verify your email",
    text: `Welcome to YKtrade! Click this link to verify your email:\n\n${link}\n\nThe link expires in 1 hour.`,
  });
}