import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProduct, validateDiscountCode } from "@/lib/db/repositories/shop.repository";
import { validateAndPriceCartItems, validateProductRules } from "@/lib/shop/pricing";
import type { Product } from "@/types/shop/product";
import {
  addMoney,
  calculateChangeDenominations,
  formatMoney,
  fromCents,
  getCashShortcutAmounts,
  lineTotalMoney,
  parseDbNumeric,
  subtractMoney,
  toCents,
  unitPriceMoney,
} from "@/utils/shop/moneyUtils";
import { createMockProduct, createMockVariant } from "../../fixtures/shop";

vi.mock("@/lib/db/repositories/shop.repository", () => ({
  getProduct: vi.fn(),
  validateDiscountCode: vi.fn(),
}));

const getProductMock = vi.mocked(getProduct);
const validateDiscountCodeMock = vi.mocked(validateDiscountCode);

describe("moneyUtils", () => {
  it.each([
    [19.99, 1999],
    ["19.99", 1999],
    [0.1 + 0.2, 30],
    [null, 0],
    [undefined, 0],
    ["abc", 0],
  ])("toCents(%j) → %s", (input, expected) => {
    expect(toCents(input)).toBe(expected);
  });

  it.each([
    [1999, 19.99],
    [5, 0.05],
    [-250, -2.5],
  ])("fromCents(%s) → %s", (input, expected) => {
    expect(fromCents(input)).toBe(expected);
  });

  it.each([
    ["12.5", 12.5],
    [null, 0],
    ["x", 0],
    [3.14159, 3.14],
  ])("parseDbNumeric(%j) → %s", (input, expected) => {
    expect(parseDbNumeric(input)).toBe(expected);
  });

  it("adds without float drift", () => {
    expect(addMoney(0.1, 0.2)).toBe(0.3);
    expect(addMoney(...Array(10).fill(0.1))).toBe(1);
    expect(addMoney("1.50", null, 2)).toBe(3.5);
    expect(addMoney()).toBe(0);
  });

  it("subtracts, builds unit prices and line totals", () => {
    expect(subtractMoney("10", 2.5)).toBe(7.5);
    expect(subtractMoney(0.3, 0.1)).toBe(0.2);
    expect(unitPriceMoney(10, 2.5)).toBe(12.5);
    expect(unitPriceMoney(10)).toBe(10);
    expect(lineTotalMoney(9.99, 1.5, 3)).toBe(34.47);
    expect(lineTotalMoney(0.1, 0, 3)).toBe(0.3);
    expect(lineTotalMoney(10, 0, 0)).toBe(0);
  });

  it.each([
    [12.5, "12.50€"],
    ["3", "3.00€"],
    [null, "0.00€"],
  ])("formatMoney(%j) → %s", (input, expected) => {
    expect(formatMoney(input)).toBe(expected);
  });

  it.each([
    [0, null],
    [-1, null],
    [100, "Entregar ao cliente: 2 × 50 €"],
    [
      37.85,
      "Entregar ao cliente: 1 × 20 € + 1 × 10 € + 1 × 5 € + 1 × 2 € + 1 × 50 c + 1 × 20 c + 1 × 10 c + 1 × 5 c",
    ],
    [0.03, "Entregar ao cliente: 1 × 2 c + 1 × 1 c"],
  ])("calculateChangeDenominations(%s)", (input, expected) => {
    expect(calculateChangeDenominations(input)).toBe(expected);
  });

  it.each([
    [0, [0]],
    [7.3, [7.3, 8, 10, 20]],
    [20, [20, 25, 30, 50]],
    [19.99, [19.99, 20, 50, 100]],
    [120, [120, 125, 130]],
  ])("getCashShortcutAmounts(%s) → %j", (input, expected) => {
    expect(getCashShortcutAmounts(input)).toEqual(expected);
  });
});

describe("validateProductRules", () => {
  const ticket = createMockProduct({
    id: 2,
    name: "Jantar de Curso",
    product_type: "event_ticket",
    channels: ["web"],
  });

  it("accepts a plain merchandise order", () => {
    expect(validateProductRules([createMockProduct()], [{ quantity: 3 }], "web")).toBeNull();
  });

  it("rejects a product not sold on the channel", () => {
    const product = createMockProduct({ channels: ["web"] });
    expect(validateProductRules([product], [{}], "pos")).toBe(
      'O produto "T-shirt NEIIST" não está disponível para encomenda no canal pos.'
    );
    expect(validateProductRules([product], [{}], "pos", { enforceChannel: false })).toBeNull();
  });

  it("only sells untracked stock on fast-pos", () => {
    const product = createMockProduct({ stock_type: "limited", channels: ["fast-pos"] });
    expect(validateProductRules([product], [{}], "fast-pos")).toBe(
      "Apenas produtos com stock untracked podem ser vendidos no balcão rápido"
    );
  });

  it("only sells food on fast-pos", () => {
    const food = createMockProduct({ product_type: "food_drink", channels: ["web", "fast-pos"] });
    expect(validateProductRules([food], [{}], "web")).toBe(
      "Produtos alimentares apenas disponíveis no balcão rápido"
    );
    expect(validateProductRules([food], [{}], "fast-pos")).toBeNull();
  });

  it("does not mix tickets with other products", () => {
    const shirt = createMockProduct({ channels: ["web"] });
    expect(
      validateProductRules([ticket, shirt], [{}, {}], "web", { orderUserIstid: "ist1123" })
    ).toBe("Bilhetes de eventos não podem ser encomendados juntamente com outros produtos");
  });

  it("requires an IST ID and a single ticket", () => {
    expect(validateProductRules([ticket], [{ quantity: 1 }], "web")).toBe(
      "A compra de bilhetes requer a identificação do estudante (IST ID)"
    );
    expect(
      validateProductRules([ticket], [{ quantity: 2 }], "web", { orderUserIstid: "ist1123" })
    ).toBe("Apenas é permitido 1 bilhete por utilizador");
    expect(validateProductRules([ticket], [{}, {}], "web", { orderUserIstid: "ist1123" })).toBe(
      "Apenas é permitido 1 bilhete por utilizador"
    );
    expect(
      validateProductRules([ticket], [{ quantity: 1 }], "web", { orderUserIstid: "ist1123" })
    ).toBeNull();
  });

  it("skips ticket rules when asked", () => {
    expect(
      validateProductRules([ticket], [{ quantity: 2 }], "web", { enforceTicketRules: false })
    ).toBeNull();
  });
});

describe("validateAndPriceCartItems", () => {
  const product: Product = createMockProduct({
    price: 10,
    variants: [createMockVariant({ id: 2, price_modifier: 2.5 })],
  });

  beforeEach(() => {
    getProductMock.mockReset();
    validateDiscountCodeMock.mockReset();
  });

  it("rejects an empty cart", async () => {
    await expect(validateAndPriceCartItems([])).resolves.toEqual({
      isValid: false,
      error: "O carrinho está vazio.",
    });
    expect(getProductMock).not.toHaveBeenCalled();
  });

  it("rejects an unknown product", async () => {
    getProductMock.mockResolvedValue(null as unknown as Product);
    await expect(validateAndPriceCartItems([{ product_id: 99, quantity: 1 }])).resolves.toEqual({
      isValid: false,
      error: "Produto inválido no pedido.",
    });
  });

  it("returns product rule errors", async () => {
    getProductMock.mockResolvedValue(createMockProduct({ channels: ["pos"] }));
    await expect(validateAndPriceCartItems([{ product_id: 1, quantity: 1 }])).resolves.toEqual({
      isValid: false,
      error: 'O produto "T-shirt NEIIST" não está disponível para encomenda no canal web.',
    });
  });

  it("prices variants and quantities, fetching each product once", async () => {
    getProductMock.mockResolvedValue(product);

    const result = await validateAndPriceCartItems([
      { product_id: 1, variant_id: 2, quantity: 2 },
      { product_id: 1, quantity: 1 },
      { product_id: 1, variant_id: 404, quantity: 1 },
    ]);

    expect(result).toMatchObject({ isValid: true, finalAmount: 45 });
    expect(result.isValid && result.productsMap.get(1)).toBe(product);
    expect(getProductMock).toHaveBeenCalledTimes(1);
  });

  it("totals ten 0.1 € items to exactly 1", async () => {
    getProductMock.mockResolvedValue(createMockProduct({ price: 0.1 }));
    await expect(
      validateAndPriceCartItems([{ product_id: 1, quantity: 10 }])
    ).resolves.toMatchObject({ isValid: true, finalAmount: 1 });
  });

  it("trims the discount code and subtracts the discount", async () => {
    getProductMock.mockResolvedValue(product);
    validateDiscountCodeMock.mockResolvedValue({ is_valid: true, discount_amount: "2.5" } as never);

    const result = await validateAndPriceCartItems(
      [{ product_id: 1, variant_id: 2, quantity: 2 }],
      {
        discountCode: "  NEIIST10 ",
        userIstid: "ist1123",
      }
    );

    expect(result).toMatchObject({ isValid: true, finalAmount: 22.5 });
    expect(validateDiscountCodeMock).toHaveBeenCalledWith("NEIIST10", "ist1123", [
      { product_id: 1, variant_id: 2, quantity: 2 },
    ]);
  });

  it("clamps a discount larger than the cart to 0", async () => {
    getProductMock.mockResolvedValue(product);
    validateDiscountCodeMock.mockResolvedValue({ is_valid: true, discount_amount: "30" } as never);

    await expect(
      validateAndPriceCartItems([{ product_id: 1, variant_id: 2, quantity: 2 }], {
        discountCode: "NEIIST10",
      })
    ).resolves.toMatchObject({ isValid: true, finalAmount: 0 });
  });

  it("ignores a blank discount code", async () => {
    getProductMock.mockResolvedValue(product);
    await validateAndPriceCartItems([{ product_id: 1, quantity: 1 }], { discountCode: "   " });
    expect(validateDiscountCodeMock).not.toHaveBeenCalled();
  });

  it("returns the discount validation error", async () => {
    getProductMock.mockResolvedValue(product);
    validateDiscountCodeMock.mockResolvedValueOnce({
      is_valid: false,
      error: "Código expirado",
    } as never);

    await expect(
      validateAndPriceCartItems([{ product_id: 1, quantity: 1 }], { discountCode: "OLD" })
    ).resolves.toEqual({ isValid: false, error: "Código expirado" });

    validateDiscountCodeMock.mockResolvedValueOnce(null as never);
    await expect(
      validateAndPriceCartItems([{ product_id: 1, quantity: 1 }], { discountCode: "OLD" })
    ).resolves.toEqual({ isValid: false, error: "Invalid discount code." });
  });
});
