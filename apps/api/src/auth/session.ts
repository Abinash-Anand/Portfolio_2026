import { createParamDecorator, HttpStatus, Inject, Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common";
import type { Request, Response } from "express";
import type { Config } from "../config.ts";
import { CONFIG } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { safeEqual } from "./crypto.ts";
import { AuthService, type AdminSession, type IssuedSession } from "./auth.service.ts";

export type AdminRequest = Request & { admin?: AdminSession };

/** `__Host-` cookies need HTTPS; a localhost development origin uses plain names. */
export function cookieNames(config: Config) {
  return config.secureCookies ? { session: "__Host-session", csrf: "__Host-csrf" } : { session: "session", csrf: "csrf" };
}

export function setSessionCookies(response: Response, config: Config, issued: IssuedSession): void {
  const names = cookieNames(config);
  const base = { secure: config.secureCookies, path: "/", expires: issued.expiresAt };
  response.cookie(names.session, issued.token, { ...base, httpOnly: true, sameSite: "lax" });
  response.cookie(names.csrf, issued.csrf, { ...base, httpOnly: false, sameSite: "strict" });   // read by the dashboard
}

export function clearSessionCookies(response: Response, config: Config): void {
  const names = cookieNames(config);
  for (const name of [names.session, names.csrf]) response.clearCookie(name, { secure: config.secureCookies, path: "/" });
}

/** State-changing requests must come from the site itself (blocks cross-site form posts and login CSRF). */
export function assertSameOrigin(request: Request, config: Config): void {
  if (request.get("origin") !== config.publicSiteOrigin) throw new ContractViolation("cross-origin request refused", HttpStatus.FORBIDDEN);
}

/** Session cookie for every admin route; for non-GET also same Origin and the double-submit CSRF header. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Inject(CONFIG) private readonly config: Config, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    request.admin = (await this.authenticate(request, true)) ?? undefined;
    return true;
  }

  /** Used by the guard and by routes that check the session themselves (status, passkey enrolment). Returns null only when `required` is false. */
  async authenticate(request: AdminRequest, required: boolean): Promise<AdminSession | null> {
    const session = await this.auth.resolveSession(request.cookies?.[cookieNames(this.config).session]);
    if (!session) {
      if (required) throw new ContractViolation("sign in required", HttpStatus.UNAUTHORIZED);
      return null;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      assertSameOrigin(request, this.config);
      const header = request.get("x-csrf-token");
      if (!header || !safeEqual(header, session.csrfSecret)) throw new ContractViolation("missing or invalid CSRF token", HttpStatus.FORBIDDEN);
    }
    return session;
  }
}

export const Admin = createParamDecorator((_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AdminRequest>().admin);
