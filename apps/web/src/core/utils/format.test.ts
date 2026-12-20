import { describe, expect, it } from "bun:test";
import { formatCEP, formatCNPJ, formatCurrency, formatNumber } from "./format";

describe("format utils", () => {
  it("formats CNPJ and CPF strings", () => {
    expect(formatCNPJ("12345678000190")).toBe("12.345.678/0001-90");
    expect(formatCNPJ("12345678901")).toBe("123.456.789-01");
    expect(formatCNPJ(null)).toBe("—");
  });

  it("formats CEP strings", () => {
    expect(formatCEP("49000000")).toBe("49000-000");
    expect(formatCEP(undefined)).toBe("—");
  });

  it("formats BRL currency", () => {
    expect(formatCurrency(1500)).toContain("1.500,00");
    expect(formatCurrency(null)).toBe("—");
  });

  it("formats numbers with optional suffix", () => {
    expect(formatNumber(420.5, "m²")).toBe("420,5 m²");
    expect(formatNumber(null, "m²")).toBe("—");
  });
});
