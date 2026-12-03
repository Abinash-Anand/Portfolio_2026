// Typed configuration from the environment. Boot fails with a clear message on anything missing or malformed, so a
// misconfigured deployment never starts half-working. Secrets are read only here and never logged.

export type EmailTransport = "console" | "resend";

export type Config = {
  readonly port: number;
  readonly databaseUrl: string;
  /** Origin the dashboard and site are served from, e.g. https://example.dev or http://localhost:8443. */
  readonly publicSiteOrigin: string;
  /** True when the site origin is https: cookies get `Secure` and the `__Host-` prefix. */
  readonly secureCookies: boolean;
  readonly adminEmail: string;
  readonly webauthnRpId: string;
  /** HMAC key for stored magic-link tokens. */
  readonly magicLinkPepper: string;
  readonly email: { readonly transport: EmailTransport; readonly from: string; readonly resendApiKey: string | null; readonly outboxFile: string | null };
  readonly buildReadToken: string;
  readonly deployHookUrl: string | null;
};

type Env = Readonly<Record<string, string | undefined>>;

function required(env: Env, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`config: ${name} is required`);
  return value;
}

function secret(env: Env, name: string, minLength = 32): string {
  const value = required(env, name);
  if (value.length < minLength) throw new Error(`config: ${name} must be at least ${minLength} characters`);
  return value;
}

export function loadConfig(env: Env = process.env): Config {
  const publicSiteOrigin = new URL(required(env, "PUBLIC_SITE_ORIGIN")).origin;
  const secureCookies = publicSiteOrigin.startsWith("https://");
  if (!secureCookies && new URL(publicSiteOrigin).hostname !== "localhost") throw new Error("config: PUBLIC_SITE_ORIGIN must be https unless it is localhost");
  const adminEmail = required(env, "ADMIN_EMAIL").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) throw new Error("config: ADMIN_EMAIL is not an email address");
  const transport = (env.EMAIL_TRANSPORT?.trim() || (secureCookies ? "resend" : "console")) as EmailTransport;
  if (transport !== "console" && transport !== "resend") throw new Error("config: EMAIL_TRANSPORT must be console or resend");
  if (transport === "console" && secureCookies) throw new Error("config: EMAIL_TRANSPORT=console is only allowed for a localhost origin");
  const deployHook = env.VERCEL_DEPLOY_HOOK_URL?.trim() || null;
  if (deployHook && !deployHook.startsWith("https://")) throw new Error("config: VERCEL_DEPLOY_HOOK_URL must be https");
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: required(env, "DATABASE_URL"),
    publicSiteOrigin,
    secureCookies,
    adminEmail,
    webauthnRpId: env.WEBAUTHN_RP_ID?.trim() || new URL(publicSiteOrigin).hostname,
    // EMAIL_CODE_PEPPER is the pre-magic-link name, still accepted so existing .env files keep working.
    magicLinkPepper: secret(env, env.MAGIC_LINK_PEPPER?.trim() ? "MAGIC_LINK_PEPPER" : env.EMAIL_CODE_PEPPER?.trim() ? "EMAIL_CODE_PEPPER" : "MAGIC_LINK_PEPPER"),
    email: {
      transport,
      from: env.EMAIL_FROM?.trim() || "Portfolio <onboarding@resend.dev>",
      resendApiKey: transport === "resend" ? required(env, "RESEND_API_KEY") : null,
      outboxFile: transport === "console" ? env.EMAIL_OUTBOX_FILE?.trim() || null : null,
    },
    buildReadToken: secret(env, "BUILD_READ_TOKEN"),
    deployHookUrl: deployHook,
  };
}
