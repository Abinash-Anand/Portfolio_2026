import { ArgumentsHost, Catch, HttpException, HttpStatus, Logger, type ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";

/** A request the contracts or business rules reject; `path` points at the offending field when known. */
export class ContractViolation extends HttpException {
  constructor(detail: string, status: number = HttpStatus.BAD_REQUEST) {
    super({ title: status === HttpStatus.CONFLICT ? "Conflict" : "Invalid request", detail }, status);
  }
}

/** Every error leaves as RFC 9457 problem+json; unexpected errors never leak messages or stacks. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger("ProblemFilter");
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let title = "Internal error";
    let detail: string | undefined;
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === "object" && body !== null) {
        const record = body as Record<string, unknown>;
        title = typeof record.title === "string" ? record.title : typeof record.error === "string" ? record.error : exception.name;
        const message = record.detail ?? record.message;
        detail = Array.isArray(message) ? message.join("; ") : typeof message === "string" ? message : undefined;
      } else {
        title = String(body);
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack ?? exception.message : String(exception));
    }
    response.status(status).type("application/problem+json").json({ type: "about:blank", title, status, ...(detail ? { detail } : {}) });
  }
}
