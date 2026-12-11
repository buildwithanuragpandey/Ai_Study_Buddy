import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../App";

describe("AI Study Buddy 2.0 Frontend", () => {
  it("renders authentication screen when unauthenticated", () => {
    localStorage.clear();
    render(<App />);
    expect(screen.getAllByText(/STUDY BUDDY AI/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("button", { name: /Sign In/i }).length).toBeGreaterThanOrEqual(1);
  });
});
