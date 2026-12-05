// Typed configuration from the environment. Boot fails with a clear message on anything missing or malformed, so a
// misconfigured deployment never starts half-working. Secrets are read only here and never logged.

export type EmailTransport = "console" | "brevo" | "resend";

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
  readonly email: { readonly transport: EmailTransport; readonly from: string; readonly brevoApiKey: string | null; readonly resendApiKey: string | null; readonly outboxFile: string | null };
  readonly buildReadToken: string;
  readonly deployHookUrl: string | null;
  /** Cloudflare R2 for video (docs/redesign/MEDIA.md §3); null until the owner sets all five R2 variables. */
  readonly media: { readonly accountId: string; readonly accessKeyId: string; readonly secretAccessKey: string; readonly bucket: string; readonly publicBase: string } | null;
  /** App-wide requests per minute per route and client (120). Raised only for local browser tests; sign-in keeps its own lower limits. */
  readonly requestsPerMinute: number;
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

/** `Name <address>` or a bare address → its parts; throws a config error on anything else. */
export function parseSender(from: string): { name: string | null; email: string } {
  const match = /^\s*(?:(.*?)\s*<([^<>\s]+@[^<>\s]+\.[^<>\s]+)>|([^<>\s]+@[^<>\s]+\.[^<>\s]+))\s*$/.exec(from);
  if (!match) throw new Error("config: EMAIL_FROM must be an address or `Name <address>`");
  return match[3] ? { name: null, email: match[3] } : { name: match[1]?.replace(/^"|"$/g, "") || null, email: match[2]! };
}

export function loadConfig(env: Env = process.env): Config {
  const publicSiteOrigin = new URL(required(env, "PUBLIC_SITE_ORIGIN")).origin;
  const secureCookies = publicSiteOrigin.startsWith("https://");
  if (!secureCookies && new URL(publicSiteOrigin).hostname !== "localhost") throw new Error("config: PUBLIC_SITE_ORIGIN must be https unless it is localhost");
  const adminEmail = required(env, "ADMIN_EMAIL").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) throw new Error("config: ADMIN_EMAIL is not an email address");
  const transport = (env.EMAIL_TRANSPORT?.trim() || (secureCookies ? "brevo" : "console")) as EmailTransport;
  if (!["console", "brevo", "resend"].includes(transport)) throw new Error("config: EMAIL_TRANSPORT must be console, brevo or resend");
  const from = env.EMAIL_FROM?.trim() || (transport === "resend" ? "Portfolio <onboarding@resend.dev>" : transport === "console" ? "Portfolio <dashboard@localhost>" : "");
  if (!from) throw new Error("config: EMAIL_FROM is required (a sender address verified in Brevo, e.g. Portfolio <you@example.com>)");
  if (transport !== "console") parseSender(from);   // a real provider needs a valid sender
  if (transport === "console" && secureCookies) throw new Error("config: EMAIL_TRANSPORT=console is only allowed for a localhost origin");
  const deployHook = env.VERCEL_DEPLOY_HOOK_URL?.trim() || null;
  if (deployHook && !deployHook.startsWith("https://")) throw new Error("config: VERCEL_DEPLOY_HOOK_URL must be https");
  const r2 = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "MEDIA_PUBLIC_BASE"] as const;
  const r2Set = r2.filter((name) => env[name]?.trim());
  if (r2Set.length > 0 && r2Set.length < r2.length) throw new Error(`config: video storage needs all of ${r2.join(", ")} (missing ${r2.filter((name) => !r2Set.includes(name)).join(", ")})`);
  let media: Config["media"] = null;
  if (r2Set.length === r2.length) {
    const publicBase = new URL(required(env, "MEDIA_PUBLIC_BASE")).origin;
    if (!publicBase.startsWith("https://") || publicBase.endsWith(".r2.dev")) throw new Error("config: MEDIA_PUBLIC_BASE must be your own https domain connected to the bucket (not r2.dev)");
    if (!/^[a-f0-9]{32}$/.test(required(env, "R2_ACCOUNT_ID"))) throw new Error("config: R2_ACCOUNT_ID must be the 32-character Cloudflare account id");
    media = { accountId: required(env, "R2_ACCOUNT_ID"), accessKeyId: required(env, "R2_ACCESS_KEY_ID"), secretAccessKey: secret(env, "R2_SECRET_ACCESS_KEY", 32), bucket: required(env, "R2_BUCKET"), publicBase };
  }
  const rate = env.RATE_LIMIT_PER_MINUTE?.trim();
  if (rate && (secureCookies || !/^[1-9][0-9]{1,4}$/.test(rate))) throw new Error("config: RATE_LIMIT_PER_MINUTE is for local tests only (a localhost origin), as a number of requests");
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
      from,
      brevoApiKey: transport === "brevo" ? required(env, "BREVO_API_KEY") : null,
      resendApiKey: transport === "resend" ? required(env, "RESEND_API_KEY") : null,
      outboxFile: transport === "console" ? env.EMAIL_OUTBOX_FILE?.trim() || null : null,
    },
    buildReadToken: secret(env, "BUILD_READ_TOKEN"),
    deployHookUrl: deployHook,
    media,
    requestsPerMinute: rate ? Number(rate) : 120,
  };
}
