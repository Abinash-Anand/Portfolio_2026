import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Req, Res, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import type { Config } from "../config.ts";
import { CONFIG } from "../common/tokens.ts";
import { ContractViolation } from "../common/problem.filter.ts";
import { AuthService, type AdminSession } from "./auth.service.ts";
import { Admin, AdminGuard, assertSameOrigin, clearSessionCookies, setSessionCookies, type AdminRequest } from "./session.ts";

function record(body: unknown, field: string): any {
  const value = (body as Record<string, unknown> | undefined)?.[field];
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ContractViolation(`${field} must be an object`);
  return value;
}
function text(body: unknown, field: string): string {
  const value = (body as Record<string, unknown> | undefined)?.[field];
  if (typeof value !== "string") throw new ContractViolation(`${field} must be a string`);
  return value;
}

@Controller("auth")
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class AuthController {
  constructor(@Inject(CONFIG) private readonly config: Config, private readonly auth: AuthService, private readonly guard: AdminGuard) {}

  /** Answers "is a passkey enrolled, am I signed in?" without an error status, so the dashboard's first load is quiet. */
  // Read-only checks run on every dashboard load; they keep the app-wide limit, not the sign-in attempt limit.
  @Get("status") @Throttle({ default: { limit: 120, ttl: 60_000 } })
  async status(@Req() request: AdminRequest) {
    return { ...(await this.auth.status()), signedIn: (await this.guard.authenticate(request, false)) !== null };
  }

  @Post("passkeys/register/options")
  @HttpCode(200)
  async registrationOptions(@Req() request: AdminRequest) {
    assertSameOrigin(request, this.config);
    await this.guard.authenticate(request, true);   // enrolment needs a session: the first passkey follows a magic-link sign-in
    return this.auth.registrationOptions();
  }

  @Post("passkeys/register/verify")
  @HttpCode(200)
  async registrationVerify(@Req() request: AdminRequest, @Body() body: unknown) {
    assertSameOrigin(request, this.config);
    await this.guard.authenticate(request, true);
    return this.auth.verifyRegistration(record(body, "response"), text(body, "deviceName"));
  }

  @Post("passkeys/login/options")
  @HttpCode(200)
  loginOptions(@Req() request: AdminRequest) {
    assertSameOrigin(request, this.config);
    return this.auth.authenticationOptions();
  }

  @Post("passkeys/login/verify")
  @HttpCode(200)
  async loginVerify(@Req() request: AdminRequest, @Res({ passthrough: true }) response: Response, @Body() body: unknown) {
    assertSameOrigin(request, this.config);
    setSessionCookies(response, this.config, await this.auth.verifyAuthentication(record(body, "response")));
    return { signedIn: true };
  }

  @Post("magic-link/request")
  @HttpCode(202)
  @Throttle({ default: { limit: 5, ttl: 15 * 60_000 } })
  async requestLink(@Req() request: AdminRequest, @Body() body: unknown) {
    assertSameOrigin(request, this.config);
    await this.auth.requestMagicLink(text(body, "email"));
    return { sent: "If that address can sign in, a link is on its way. It works once, for 15 minutes." };
  }

  @Post("magic-link/verify")
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 15 * 60_000 } })
  async verifyLink(@Req() request: AdminRequest, @Res({ passthrough: true }) response: Response, @Body() body: unknown) {
    assertSameOrigin(request, this.config);
    setSessionCookies(response, this.config, await this.auth.verifyMagicLink(text(body, "token")));
    return { signedIn: true };
  }

  @Get("me") @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @UseGuards(AdminGuard)
  async me(@Admin() session: AdminSession) {
    return { email: this.config.adminEmail, method: session.method, expiresAt: session.expiresAt, passkeys: await this.auth.listPasskeys() };
  }

  @Delete("passkeys/:id")
  @UseGuards(AdminGuard)
  async deletePasskey(@Param("id") id: string) {
    await this.auth.deletePasskey(id);
    return { deleted: id };
  }

  @Post("logout")
  @HttpCode(200)
  @UseGuards(AdminGuard)
  async logout(@Admin() session: AdminSession, @Res({ passthrough: true }) response: Response) {
    await this.auth.revokeSession(session.sessionId);
    clearSessionCookies(response, this.config);
    return { signedOut: true };
  }
}
