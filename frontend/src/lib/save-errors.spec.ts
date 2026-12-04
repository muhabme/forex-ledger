import { describe, expect, it } from "vitest";

import { ApiError } from "@/network/client/api-client.ts";

import { describeSaveError, toFieldErrors } from "./save-errors.ts";

const LABELS = { categoryId: "Category", name: "Name" };

function validationError(errors: object[]): ApiError {
  return new ApiError("POST", "/subscriptions", 400, {
    message: "The given data was invalid.",
    errors,
  });
}

describe("toFieldErrors", () => {
  it("puts each message under its field, named by the field's label", () => {
    const error = validationError([
      {
        property: "categoryId",
        constraints: { exists: "categoryId must be an existing category" },
      },
      { property: "name", constraints: { isNotEmpty: "Too short" } },
      { property: "extra", constraints: { whitelist: "extra is not allowed" } },
    ]);

    expect(toFieldErrors(error, LABELS)).toEqual({
      categoryId: "Category must be an existing category",
      name: "Too short",
    });
  });

  it("finds none in an error that isn't from the API", () => {
    expect(toFieldErrors(new Error("offline"), LABELS)).toEqual({});
  });
});

describe("describeSaveError", () => {
  it("leaves field errors to the fields", () => {
    const error = validationError([
      { property: "name", constraints: { isNotEmpty: "name is empty" } },
    ]);

    expect(describeSaveError(error, LABELS, "Try again.")).toBeNull();
  });

  it("shows the back end's message", () => {
    const error = new ApiError("POST", "/expenses", 503, {
      message: "Exchange rates are unavailable right now.",
    });

    expect(describeSaveError(error, LABELS, "Try again.")).toBe(
      "Exchange rates are unavailable right now.",
    );
  });

  it("falls back when there is no message", () => {
    expect(describeSaveError(new Error("offline"), LABELS, "Try again.")).toBe(
      "Try again.",
    );
  });
});
