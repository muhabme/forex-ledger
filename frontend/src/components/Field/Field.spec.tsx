// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Field } from "./Field.tsx";

describe("Field", () => {
  afterEach(() => {
    cleanup();
  });

  it("labels the control it renders", () => {
    render(<Field label="Name">{(control) => <input {...control} />}</Field>);

    const input = screen.getByLabelText("Name");

    expect(input.getAttribute("aria-describedby")).toBeNull();
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });

  it("uses the given id", () => {
    render(
      <Field id="name" label="Name">
        {(control) => <input {...control} />}
      </Field>,
    );

    expect(screen.getByLabelText("Name").id).toBe("name");
  });

  it("describes the control with its hint and error, and marks it invalid", () => {
    render(
      <Field id="name" label="Name" hint="As on your card." error="Required.">
        {(control) => <input {...control} />}
      </Field>,
    );

    const input = screen.getByLabelText("Name");

    expect(input.getAttribute("aria-describedby")).toBe("name-hint name-error");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("As on your card.").id).toBe("name-hint");
    expect(screen.getByText("Required.").id).toBe("name-error");
  });
});
