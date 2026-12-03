import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { Logger } from "@nestjs/common";
import type { Config } from "../config.ts";

/** Outbound email (sign-in links and sign-in notifications only). Implementations must never log secrets. */
export interface EmailPort {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

/**
 * localhost only (enforced by config): prints the message to the API log so sign-in links work without a provider.
 * With `outboxFile` (EMAIL_OUTBOX_FILE), each message is also appended there as one JSON line, for browser tests.
 */
export class ConsoleEmail implements EmailPort {
  private readonly logger = new Logger("Email");
  constructor(private readonly outboxFile: string | null = null) {
    if (outboxFile) mkdirSync(dirname(outboxFile), { recursive: true });
  }
  async send(message: { to: string; subject: string; text: string }): Promise<void> {
    this.logger.log(`[dev email to ${message.to}] ${message.subject}\n${message.text}`);
    if (this.outboxFile) appendFileSync(this.outboxFile, `${JSON.stringify(message)}\n`);
  }
}

/** Resend REST API (https://resend.com/docs/api-reference/emails/send-email). */
export class ResendEmail implements EmailPort {
  constructor(private readonly apiKey: string, private readonly from: string, private readonly request: typeof fetch = fetch) {}
  async send(message: { to: string; subject: string; text: string }): Promise<void> {
    const response = await this.request("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [message.to], subject: message.subject, text: message.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`email provider responded ${response.status}`);
  }
}

export function createEmail(config: Config): EmailPort {
  return config.email.transport === "resend" ? new ResendEmail(config.email.resendApiKey!, config.email.from) : new ConsoleEmail(config.email.outboxFile);
}
