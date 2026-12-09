import { describe, expect, it } from "vitest";
import { interpretProductSearchParams } from "../searchParams";

describe("interpretProductSearchParams", () => {
  it("stosuje wartości domyślne, gdy brak parametrów", () => {
    const { criteria, ui, warnings } = interpretProductSearchParams({});
    expect(criteria).toEqual({ sort: "name" });
    expect(ui).toEqual({ type: "all", stock: "all", sort: "name" });
    expect(warnings).toEqual([]);
  });

  it("akceptuje poprawne parametry bez ostrzeżeń", () => {
    const { criteria, ui, warnings } = interpretProductSearchParams({
      type: "gpu",
      stock: "available",
      sort: "newest",
    });
    expect(criteria).toEqual({ type: "gpu", stock: "available", sort: "newest" });
    expect(ui).toEqual({ type: "gpu", stock: "available", sort: "newest" });
    expect(warnings).toEqual([]);
  });

  it("ignoruje nieznane klucze", () => {
    const { criteria, warnings } = interpretProductSearchParams({ foo: "bar" } as any);
    expect(criteria).toEqual({ sort: "name" });
    expect(warnings).toEqual([]);
  });

  it("wraca do wartości domyślnej i ostrzega przy nierozpoznanej wartości", () => {
    const { criteria, ui, warnings } = interpretProductSearchParams({ type: "laptop" } as any);
    expect(criteria.type).toBeUndefined();
    expect(ui.type).toBe("all");
    expect(warnings).toHaveLength(1);
  });

  it("wraca do wartości domyślnej i ostrzega przy wielokrotnym parametrze", () => {
    const { ui, warnings } = interpretProductSearchParams({ sort: ["name", "newest"] } as any);
    expect(ui.sort).toBe("name");
    expect(warnings).toHaveLength(1);
  });

  it("wraca do wartości domyślnej i ostrzega przy pustej wartości", () => {
    const { ui, warnings } = interpretProductSearchParams({ stock: "" } as any);
    expect(ui.stock).toBe("all");
    expect(warnings).toHaveLength(1);
  });
});
