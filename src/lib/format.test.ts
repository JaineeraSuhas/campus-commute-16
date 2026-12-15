import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";

describe("formatPrice", () => {
  it("shows whole rupees without decimals", () => {
    expect(formatPrice(150)).toBe("₹150");
    expect(formatPrice("40.00")).toBe("₹40");
  });
  it("keeps paise when present", () => {
    expect(formatPrice(12.5)).toBe("₹12.50");
  });
  it("treats missing values as zero", () => {
    expect(formatPrice(null)).toBe("₹0");
    expect(formatPrice(undefined)).toBe("₹0");
  });
});
