import { describe, expect, it } from "vitest";

import { productsConfig } from "@/config/products.config";

describe("server product catalog", () => {
  it("does not offer any paid products", () => {
    expect(productsConfig).toEqual([]);
  });
});
