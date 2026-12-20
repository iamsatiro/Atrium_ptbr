import { Catch, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { ExceptionFilter, ArgumentsHost } from "@nestjs/common";
import type { Response } from "express";

function reasonPhrase(status: number): string | undefined {
  const name: string | undefined = HttpStatus[status] as string | undefined;
  if (!name) return undefined;
  return name
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function clientErrorStatus(exception: unknown): number | undefined {
  if (!(exception instanceof Error)) return undefined;
  const err = exception as Error & { status?: unknown; statusCode?: unknown; expose?: unknown };
  if (err.expose !== true) return undefined;
  const status = typeof err.status === "number" ? err.status : err.statusCode;
  if (typeof status !== "number" || status < 400 || status > 499) return undefined;
  return status;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = "Internal server error";
    let error = "Internal Server Error";
    let code: string | undefined;

    const clientStatus = clientErrorStatus(exception);

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === "string") {
        message = res;
      } else if (typeof res === "object" && res !== null) {
        const obj = res as Record<string, unknown>;
        message = (obj.message as string | string[]) ?? message;
        error = (obj.error as string) ?? reasonPhrase(statusCode) ?? error;
        if (typeof obj.code === "string") code = obj.code;
      }
    } else if (clientStatus !== undefined) {
      statusCode = clientStatus;
      message = (exception as Error).message;
      error = reasonPhrase(clientStatus) ?? error;
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error("Unknown exception", exception);
    }

    response.status(statusCode).json({
      statusCode,
      ...(code ? { code } : {}),
      message,
      error,
    });
  }
}
