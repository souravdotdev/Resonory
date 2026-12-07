import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Card } from "./card";

describe("Card", () => {
  it("renders its children", () => {
    render(
      <Card>
        <p>Nothing here yet</p>
      </Card>,
    );

    expect(screen.getByText("Nothing here yet")).toBeTruthy();
  });

  it("forwards other props to its element", () => {
    render(
      <Card aria-label="Empty Library" data-testid="c">
        x
      </Card>,
    );

    expect(screen.getByLabelText("Empty Library")).toBe(screen.getByTestId("c"));
  });
});
