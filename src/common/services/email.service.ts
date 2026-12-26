import { EventEmitter } from "node:events";

import { envConfig } from "../../config/env.config.js";

import { emailTransporter } from "../clients/email.client.js";
import { BadRequestException } from "../utils/errors/exception.errors.js";

const { email } = envConfig;

interface ISendEmailPayload {
  to: string;
  subject?: string;
  html?: string;
  attachments?: any[];
}

export const sendEmail = async ({
  to,
  subject = "No reply",
  html,
  attachments = [],
}: ISendEmailPayload) => {
  if (!html && !attachments?.length) {
    throw new BadRequestException(
      "Message or attachments are required",
      null,
      "SEND_MAIL_ERROR"
    );
  }

  try {
    const info = await emailTransporter.sendMail({
      from: `"NO-reply" <${email.user}>`,
      to,
      subject,
      html,
      attachments,
    });

    console.log("Message sent: %s", info.messageId);
    return true;
  } catch (err: any) {
    console.warn("Mail skipped in dev mode:", err?.message ?? err);
    console.log("DEV Mail Payload:", { to, subject, html });
    return false;
  }
};

export const eventEmitter = new EventEmitter();

eventEmitter.on(
  "sendMailEvent",
  async ({ to, subject = "No reply", html, attachments = [] }: ISendEmailPayload) => {
    await sendEmail({
      to,
      subject,
      html,
      attachments,
    });

    console.log("data received successfully.");
  }
);