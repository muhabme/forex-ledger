// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Button } from "./Button.tsx";

describe("Button", () => {
  afterEach(() => {
    cleanup();
  });

  it("passes native props and the ref to the button", () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();

    render(
      <Button ref={ref} name="save" onClick={onClick}>
        Save
      </Button>,
    );

    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Save",
    });

    fireEvent.click(button);

    expect(ref.current).toBe(button);
    expect(button.name).toBe("save");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("doesn't submit its form unless it is a submit button", () => {
    const onSubmit = vi.fn();

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Button>Cancel</Button>
        <Button type="submit">Save</Button>
      </form>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("lets className override its own classes", () => {
    render(<Button className="focus-visible:outline-accent">Retry</Button>);

    const { classList } = screen.getByRole("button");

    expect(classList.contains("focus-visible:outline-accent")).toBe(true);
    expect(classList.contains("focus-visible:outline-secondary")).toBe(false);
  });
});
