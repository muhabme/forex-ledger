import { STATUS_CODES } from "node:http";

import type {
  ArgumentsHost,
  ExceptionFilter as NestExceptionFilter,
} from "@nestjs/common";
import { Catch, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { Response } from "express";

import { ValidationException } from "@/lib/exceptions/validation.exception.js";
import { ErrorResponse } from "@/lib/responses/error.response.js";

function toConstantCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
}

/** Turns every thrown exception into an ErrorResponse body. */
@Catch()
export class ExceptionFilter implements NestExceptionFilter {
  private readonly logger = new Logger(ExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.format(exception);

    host.switchToHttp().getResponse<Response>().status(body.status).json(body);
  }

  private format(exception: unknown): ErrorResponse {
    if (!(exception instanceof HttpException)) {
      // Unexpected errors are logged in full but never sent to the client.
      this.logger.error(exception);

      return ErrorResponse.from({
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        exception: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong.",
        errors: null,
      });
    }

    const status = exception.getStatus();

    return ErrorResponse.from({
      status,
      exception: toConstantCase(exception.name),
      message: this.messageOf(exception) ?? STATUS_CODES[status] ?? "Error",
      errors:
        exception instanceof ValidationException ? exception.errors : null,
    });
  }

  // The message given when the exception was thrown, e.g. new NotFoundException("Expense not found").
  private messageOf(exception: HttpException): string | undefined {
    const body = exception.getResponse();

    if (typeof body === "string") {
      return body;
    }

    const { message } = body as { message?: unknown };

    return typeof message === "string" ? message : undefined;
  }
}
