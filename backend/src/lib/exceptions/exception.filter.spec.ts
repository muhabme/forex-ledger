import { afterEach, describe, expect, it, jest } from "@jest/globals";
import type { ArgumentsHost } from "@nestjs/common";
import {
  ConflictException,
  HttpException,
  Logger,
  NotFoundException,
} from "@nestjs/common";

import { ExceptionFilter } from "./exception.filter.js";
import { ValidationException } from "./validation.exception.js";

function catchException(exception: unknown) {
  const response = { status: jest.fn(), json: jest.fn() };

  response.status.mockReturnValue(response);

  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  new ExceptionFilter().catch(exception, host);

  return {
    status: response.status.mock.calls[0]?.[0],
    body: response.json.mock.calls[0]?.[0],
  };
}

describe("ExceptionFilter", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the message an exception was thrown with", () => {
    const { status, body } = catchException(
      new NotFoundException("Expense not found."),
    );

    expect(status).toBe(404);
    expect(body).toEqual({
      status: 404,
      exception: "NOT_FOUND_EXCEPTION",
      message: "Expense not found.",
      errors: null,
    });
  });

  it("falls back to the status text when there is no message", () => {
    const { body } = catchException(new HttpException({ reason: "x" }, 409));

    expect(body).toMatchObject({ status: 409, message: "Conflict" });
  });

  it("names the exception in constant case", () => {
    const { body } = catchException(new ConflictException());

    expect(body).toMatchObject({ exception: "CONFLICT_EXCEPTION" });
  });

  it("lists every invalid property for a validation error", () => {
    const { status, body } = catchException(
      new ValidationException([
        { property: "amount", constraints: { isInt: "amount must be..." } },
        { property: "date" },
      ]),
    );

    expect(status).toBe(400);
    expect(body).toEqual({
      status: 400,
      exception: "VALIDATION_EXCEPTION",
      message: "The given data was invalid.",
      errors: [
        { property: "amount", constraints: { isInt: "amount must be..." } },
        { property: "date", constraints: {} },
      ],
    });
  });

  it("hides unexpected errors behind a 500 and logs them", () => {
    const logError = jest
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined);
    const error = new Error("connection string with a password");

    const { status, body } = catchException(error);

    expect(status).toBe(500);
    expect(body).toEqual({
      status: 500,
      exception: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong.",
      errors: null,
    });
    expect(logError).toHaveBeenCalledWith(error);
  });
});
