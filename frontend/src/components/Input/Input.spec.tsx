// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Input } from "./Input.tsx";

describe("Input", () => {
  afterEach(() => {
    cleanup();
  });

  it("passes native props and the ref to the input", () => {
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();

    render(
      <Input
        ref={ref}
        label="Note"
        name="note"
        placeholder="Optional"
        maxLength={20}
        onChange={onChange}
      />,
    );

    const input = screen.getByLabelText<HTMLInputElement>("Note");

    fireEvent.change(input, { target: { value: "Lunch" } });

    expect(ref.current).toBe(input);
    expect(input.name).toBe("note");
    expect(input.placeholder).toBe("Optional");
    expect(input.maxLength).toBe(20);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("shows the suffix inside the field, hidden from assistive technology", () => {
    render(<Input label="Weight" suffix="kg" />);

    expect(screen.getByText("kg").getAttribute("aria-hidden")).toBe("true");
  });

  it("lets a class passed in override the base styles", () => {
    render(<Input label="Note" className="px-6" />);

    const { classList } = screen.getByLabelText("Note");

    expect(classList.contains("px-6")).toBe(true);
    expect(classList.contains("px-3.5")).toBe(false);
  });
});
