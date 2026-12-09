import { describe, expect, it } from "vitest";
import { isValidQuantity, parseCartItemId, parseCartProductId } from "../validate";

describe("isValidQuantity", () => {
  it("akceptuje całkowite wartości z zakresu 1..99", () => {
    expect(isValidQuantity(1)).toBe(true);
    expect(isValidQuantity(50)).toBe(true);
    expect(isValidQuantity(99)).toBe(true);
  });

  it("odrzuca zero, wartości ujemne, ułamki i wartości powyżej 99", () => {
    expect(isValidQuantity(0)).toBe(false);
    expect(isValidQuantity(-1)).toBe(false);
    expect(isValidQuantity(1.5)).toBe(false);
    expect(isValidQuantity(100)).toBe(false);
  });

  it("odrzuca wartości nienumeryczne", () => {
    expect(isValidQuantity("1")).toBe(false);
    expect(isValidQuantity(null)).toBe(false);
    expect(isValidQuantity(undefined)).toBe(false);
    expect(isValidQuantity(Number.NaN)).toBe(false);
  });
});

describe("parseCartItemId", () => {
  it("akceptuje dodatnie liczby całkowite", () => {
    expect(parseCartItemId(1)).toBe(1);
    expect(parseCartItemId(42)).toBe(42);
  });

  it("odrzuca zero, wartości ujemne, ułamkowe i nienumeryczne", () => {
    expect(parseCartItemId(0)).toBeNull();
    expect(parseCartItemId(-5)).toBeNull();
    expect(parseCartItemId(1.5)).toBeNull();
    expect(parseCartItemId("1")).toBeNull();
    expect(parseCartItemId(null)).toBeNull();
  });
});

describe("parseCartProductId", () => {
  it("akceptuje liczby i ciągi tekstowe reprezentujące dodatnie liczby całkowite", () => {
    expect(parseCartProductId(1)).toBe(1);
    expect(parseCartProductId("7")).toBe(7);
  });

  it("odrzuca zero, wartości ujemne i spoza zakresu Int32, oraz śmieci", () => {
    expect(parseCartProductId(0)).toBeNull();
    expect(parseCartProductId(-1)).toBeNull();
    expect(parseCartProductId(2147483648)).toBeNull();
    expect(parseCartProductId("abc")).toBeNull();
    expect(parseCartProductId(undefined)).toBeNull();
  });
});
