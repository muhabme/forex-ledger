// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Select } from "./Select.tsx";

const OPTIONS = [
  { value: "food", label: "Food" },
  { value: "rent", label: "Rent", disabled: true },
];

function optionsOf(select: HTMLSelectElement) {
  return Array.from(select.options, ({ textContent, disabled }) => ({
    textContent,
    disabled,
  }));
}

describe("Select", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the options after an unselectable placeholder", () => {
    render(
      <Select
        label="Category"
        placeholder="Pick one"
        options={OPTIONS}
        defaultValue=""
      />,
    );

    expect(
      optionsOf(screen.getByLabelText<HTMLSelectElement>("Category")),
    ).toEqual([
      { textContent: "Pick one", disabled: true },
      { textContent: "Food", disabled: false },
      { textContent: "Rent", disabled: true },
    ]);
  });

  it("renders only the options without a placeholder", () => {
    render(<Select label="Category" options={OPTIONS} />);

    expect(
      screen.getByLabelText<HTMLSelectElement>("Category").options,
    ).toHaveLength(2);
  });

  it("passes native props to the select", () => {
    const onChange = vi.fn();

    render(
      <Select
        label="Category"
        name="category"
        options={OPTIONS}
        value="food"
        onChange={onChange}
      />,
    );

    const select = screen.getByLabelText<HTMLSelectElement>("Category");

    fireEvent.change(select, { target: { value: "food" } });

    expect(select.name).toBe("category");
    expect(select.value).toBe("food");
    expect(onChange).toHaveBeenCalledOnce();
  });
});
