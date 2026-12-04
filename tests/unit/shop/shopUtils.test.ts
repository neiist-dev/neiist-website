import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentMethod } from "@/types/shop/payment";
import {
  buildProductImageUrl,
  calculateCartSubtotal,
  decodeVariantOptionsFromStorage,
  encodeVariantOptionsForStorage,
  findItemVariant,
  formatCampus,
  formatTimer,
  formatVariantSimple,
  getCampusLocation,
  getCartItemUnitPrice,
  getColorFromOptions,
  getCompactProductsSummary,
  getDistinctOptionValues,
  getInventoryStatus,
  getItemImage,
  getLocalizedPaymentMethods,
  getProductImages,
  getProductOptionNames,
  getProductStock,
  getProductTimingBadge,
  getProductUnavailableReason,
  isColorKey,
  isProductDeadlinePassed,
  isProductUpcoming,
  joinNameHex,
  matchesSelections,
  restoreVariantOptionOrder,
  sanitizeOrder,
  splitNameHex,
  toCartOrderItems,
} from "@/utils/shop/shopUtils";
import {
  createMockCartItem,
  createMockOrder,
  createMockOrderItem,
  createMockProduct,
  createMockVariant,
} from "../../fixtures/shop";

const NOW = new Date(2026, 2, 10, 12, 0);
const PAST = new Date(2026, 2, 9, 12, 0).toISOString();
const FUTURE = new Date(2026, 2, 11, 12, 0).toISOString();

describe("images", () => {
  it.each([
    ["abc", "/api/shop/photo/abc"],
    ["/api/shop/photo/abc", "/api/shop/photo/abc"],
    ["api/shop/photo/abc", "/api/shop/photo/abc"],
    ["https://cdn.x/y.png", "https://cdn.x/y.png"],
    ["", ""],
  ])("buildProductImageUrl(%j) → %j", (input, expected) => {
    expect(buildProductImageUrl(input)).toBe(expected);
  });

  it("lists product images first, then variant images, without duplicates", () => {
    const product = createMockProduct({
      images: ["a", "b"],
      variants: [createMockVariant({ images: ["b", "c"] }), createMockVariant({ images: [""] })],
    });
    expect(getProductImages(product)).toEqual(["a", "b", "c"]);
  });

  it("prefers the variant image, then the product image", () => {
    const product = createMockProduct({ images: ["p"] });
    expect(getItemImage(product, createMockVariant({ images: ["v"] }))).toBe("v");
    expect(getItemImage(product, createMockVariant({ images: [] }))).toBe("p");
    expect(getItemImage(createMockProduct())).toBeNull();
  });
});

describe("colour parsing", () => {
  it.each([
    ["Azul - #0000ff", { name: "Azul", hex: "#0000ff" }],
    ["Azul #00f", { name: "Azul", hex: "#00f" }],
    ["#fff", { name: "", hex: "#fff" }],
    ["Preto", { name: "Preto", hex: "" }],
    [undefined, { name: "", hex: "" }],
  ])("splitNameHex(%j)", (input, expected) => {
    expect(splitNameHex(input)).toEqual(expected);
  });

  it("joins a name and hex", () => {
    expect(joinNameHex("Azul", "#00f")).toBe("Azul - #00f");
    expect(joinNameHex("", "#00f")).toBe("#00f");
    expect(joinNameHex(" Azul ", "")).toBe("Azul");
    expect(joinNameHex()).toBe("");
  });

  it("recognises colour keys in pt and en", () => {
    expect(isColorKey(" Cor ")).toBe(true);
    expect(isColorKey("colour")).toBe(true);
    expect(isColorKey("Tamanho")).toBe(false);
    expect(isColorKey()).toBe(false);
  });

  it("reads the colour from options before the label", () => {
    expect(getColorFromOptions({ Cor: "Azul - #00f", Tamanho: "M" })).toEqual({
      name: "Azul",
      hex: "#00f",
    });
    expect(getColorFromOptions({ Cor: "Preto" })).toEqual({ name: "Preto", hex: undefined });
    expect(getColorFromOptions(null, "Cor: Vermelho #f00 | Tamanho: L")).toEqual({
      name: "Vermelho",
      hex: "#f00",
    });
    expect(getColorFromOptions({ Tamanho: "M" }, "Tamanho: M, Cor: Verde")).toEqual({
      name: "Verde",
      hex: undefined,
    });
    expect(getColorFromOptions({ Tamanho: "M" })).toEqual({});
  });
});

describe("variant text", () => {
  it("orders colour, size, then other options", () => {
    const result = formatVariantSimple({ Material: "Algodão", Tamanho: "M", Cor: "Azul - #00f" });
    expect(result.text).toBe("Azul - M - Algodão");
    expect(result.colorInfo).toEqual({ name: "Azul", hex: "#00f" });
  });

  it("falls back to the label when there are no options", () => {
    expect(formatVariantSimple({}, "Único").text).toBe("Único");
    expect(formatVariantSimple(null).text).toBe("");
  });

  it("summarises order items with their variant", () => {
    expect(
      getCompactProductsSummary([
        createMockOrderItem({ variant_options: { Cor: "Preto", Tamanho: "L" } }),
        createMockOrderItem({ product_name: "Caneca" }),
      ])
    ).toEqual(["T-shirt NEIIST Preto - L", "Caneca"]);
  });
});

describe("variant selection", () => {
  const blue = createMockVariant({ id: 2, options: { Cor: "Azul", Tamanho: "M" } });
  const black = createMockVariant({ id: 3, options: { Cor: "Preto", Tamanho: "L" } });
  const product = createMockProduct({ variants: [blue, black] });

  it("matches selections ignoring quotes and whitespace", () => {
    expect(matchesSelections({ Tamanho: '"M"' }, { Tamanho: " M" })).toBe(true);
    expect(matchesSelections({ Tamanho: "M" }, { Tamanho: "L" })).toBe(false);
    expect(matchesSelections(undefined, {})).toBe(true);
  });

  it("finds a variant by id, by string id, or by options", () => {
    expect(findItemVariant(product, { variant_id: 3 })).toBe(black);
    expect(findItemVariant(product, { variant_id: "2" as unknown as number })).toBe(blue);
    expect(findItemVariant(product, { variant_id: 99, variant_options: { Cor: "Preto" } })).toBe(
      black
    );
    expect(findItemVariant(product, {})).toBeUndefined();
    expect(findItemVariant(createMockProduct(), { variant_id: 2 })).toBeUndefined();
  });

  it("lists option names and values in first-seen order", () => {
    expect(getProductOptionNames([blue, black])).toEqual(["Cor", "Tamanho"]);
    expect(getProductOptionNames()).toEqual([]);
    expect(getDistinctOptionValues([black, blue, black], "Cor")).toEqual(["Preto", "Azul"]);
    expect(getDistinctOptionValues([blue], "Material")).toEqual([]);
  });
});

describe("option order storage", () => {
  it("round-trips the option order", () => {
    const encoded = encodeVariantOptionsForStorage({ Tamanho: "M", Cor: "Azul" });
    expect(encoded).toEqual({ "__ord0000__::Tamanho": "M", "__ord0001__::Cor": "Azul" });

    const reversed = Object.fromEntries(Object.entries(encoded).reverse());
    expect(Object.keys(decodeVariantOptionsFromStorage(reversed))).toEqual(["Tamanho", "Cor"]);
  });

  it("leaves plain options unchanged", () => {
    expect(decodeVariantOptionsFromStorage({ Cor: "Azul" })).toEqual({ Cor: "Azul" });
    expect(decodeVariantOptionsFromStorage(null)).toEqual({});
  });

  it("puts unprefixed keys after ordered ones", () => {
    const decoded = decodeVariantOptionsFromStorage({ Extra: "x", "__ord0000__::Cor": "Azul" });
    expect(Object.keys(decoded)).toEqual(["Cor", "Extra"]);
  });

  it("restores the order on every variant", () => {
    const [variant] = restoreVariantOptionOrder([
      createMockVariant({ options: { "__ord0001__::Cor": "Azul", "__ord0000__::Tamanho": "M" } }),
    ]);
    expect(Object.keys(variant.options)).toEqual(["Tamanho", "Cor"]);
    expect(restoreVariantOptionOrder(undefined)).toEqual([]);
  });
});

describe("availability", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("getProductStock", () => {
    it("returns null for untracked and on-demand stock", () => {
      expect(getProductStock(createMockProduct({ stock_quantity: 5 }))).toBeNull();
      expect(getProductStock(createMockProduct({ stock_type: "on_demand" }))).toBeNull();
    });

    it("clamps product stock at 0", () => {
      expect(
        getProductStock(createMockProduct({ stock_type: "limited", stock_quantity: -3 }))
      ).toBe(0);
      expect(getProductStock(createMockProduct({ stock_type: "limited", stock_quantity: 7 }))).toBe(
        7
      );
    });

    it("sums only active variants", () => {
      const product = createMockProduct({
        stock_type: "limited",
        stock_quantity: 100,
        variants: [
          createMockVariant({ active: true, stock_quantity: 3 }),
          createMockVariant({ active: false, stock_quantity: 5 }),
          createMockVariant({ active: true, stock_quantity: -1 }),
        ],
      });
      expect(getProductStock(product)).toBe(3);
      expect(getProductStock(product, createMockVariant({ stock_quantity: 4 }))).toBe(4);
      expect(
        getProductStock(product, createMockVariant({ active: false, stock_quantity: 4 }))
      ).toBe(0);
    });
  });

  it("only closes on-demand products after their deadline", () => {
    expect(isProductDeadlinePassed({ stock_type: "on_demand", order_deadline: PAST })).toBe(true);
    expect(isProductDeadlinePassed({ stock_type: "on_demand", order_deadline: FUTURE })).toBe(
      false
    );
    expect(isProductDeadlinePassed({ stock_type: "limited", order_deadline: PAST })).toBe(false);
    expect(isProductDeadlinePassed(null)).toBe(false);
  });

  it("treats a future order_start as upcoming", () => {
    expect(isProductUpcoming({ order_start: FUTURE })).toBe(true);
    expect(isProductUpcoming({ order_start: PAST })).toBe(false);
    expect(isProductUpcoming({})).toBe(false);
  });

  it.each([
    ["sales_disabled", { active: false, order_start: FUTURE }],
    ["scheduled", { order_start: FUTURE }],
    ["closed", { stock_type: "on_demand" as const, order_deadline: PAST }],
    ["sold_out", { stock_type: "limited" as const, stock_quantity: 0 }],
    ["on_sale", { stock_type: "limited" as const, stock_quantity: 2 }],
    ["on_sale", { stock_type: "untracked" as const }],
    ["on_sale", { active: undefined }],
  ])("getInventoryStatus → %s", (expected, overrides) => {
    expect(getInventoryStatus(createMockProduct(overrides))).toBe(expected);
  });

  describe("getProductUnavailableReason", () => {
    const dict = {
      error_upcoming: "Disponível a {date}",
      error_deadline: "Prazo terminado",
      error_unavailable: "Indisponível",
    };

    it("explains why a product can't be bought", () => {
      expect(
        getProductUnavailableReason(createMockProduct({ order_start: FUTURE }), null, dict)
      ).toBe(`Disponível a ${new Date(FUTURE).toLocaleDateString()}`);
      expect(
        getProductUnavailableReason(
          createMockProduct({ stock_type: "on_demand", order_deadline: PAST }),
          null,
          dict
        )
      ).toBe("Prazo terminado");
    });

    it("requires an active variant when the product has variants", () => {
      const variant = createMockVariant();
      const product = createMockProduct({ variants: [variant] });
      expect(getProductUnavailableReason(product, null, dict)).toBe("Indisponível");
      expect(getProductUnavailableReason(product, createMockVariant({ active: false }), dict)).toBe(
        "Indisponível"
      );
      expect(getProductUnavailableReason(product, variant, dict)).toBeNull();
    });

    it("checks limited stock", () => {
      const soldOut = createMockProduct({ stock_type: "limited", stock_quantity: 0 });
      const inStock = createMockProduct({ stock_type: "limited", stock_quantity: 1 });
      expect(getProductUnavailableReason(soldOut, null, dict)).toBe("Indisponível");
      expect(getProductUnavailableReason(inStock, null, dict)).toBeNull();
    });
  });

  it("shows coming soon, then unavailable, on the timing badge", () => {
    const dict = { coming_soon: "Brevemente", unavailable: "Indisponível" };
    expect(getProductTimingBadge({ order_start: FUTURE }, dict)).toBe("Brevemente");
    expect(getProductTimingBadge({ stock_type: "on_demand", order_deadline: PAST }, dict)).toBe(
      "Indisponível"
    );
    expect(getProductTimingBadge(null, dict)).toBeNull();
  });
});

describe("cart", () => {
  it("adds 0.1 € items without float drift", () => {
    const cheap = createMockProduct({ price: 0.1 });
    expect(
      calculateCartSubtotal([
        createMockCartItem({ product: cheap, quantity: 3 }),
        createMockCartItem({ product: cheap, quantity: 7 }),
      ])
    ).toBe(1);
    expect(calculateCartSubtotal([])).toBe(0);
  });

  it("adds the variant price modifier", () => {
    const product = createMockProduct({
      price: 10,
      variants: [createMockVariant({ id: 2, price_modifier: 2.5 })],
    });
    const item = createMockCartItem({ product, variantId: 2, quantity: 2 });

    expect(getCartItemUnitPrice(item)).toBe(12.5);
    expect(getCartItemUnitPrice(createMockCartItem({ product }))).toBe(10);
    expect(calculateCartSubtotal([item])).toBe(25);
  });

  it("maps the cart to order items", () => {
    expect(
      toCartOrderItems([
        createMockCartItem({ quantity: 2 }),
        createMockCartItem({ product: createMockProduct({ id: 5 }), variantId: 9 }),
      ])
    ).toEqual([
      { product_id: 1, variant_id: null, quantity: 2 },
      { product_id: 5, variant_id: 9, quantity: 1 },
    ]);
  });
});

describe("sanitizeOrder", () => {
  it("masks contact details and drops private fields", () => {
    const order = sanitizeOrder(
      createMockOrder({
        customer_email: "joao.silva@tecnico.pt",
        customer_phone: "912345678",
        customer_nif: "123456789",
        notes: "Entregar à Ana",
      })
    );

    expect(order).toMatchObject({
      customer_email: "jo***@tecnico.pt",
      customer_phone: "9123***78",
      customer_nif: undefined,
      notes: undefined,
      order_number: "NEI-0001",
    });
  });

  it.each([
    ["ab@x.pt", "***@x.pt"],
    ["no-at-sign", "***"],
  ])("masks email %j as %j", (email, expected) => {
    expect(sanitizeOrder(createMockOrder({ customer_email: email })).customer_email).toBe(expected);
  });

  it("hides short phones and leaves missing fields undefined", () => {
    const order = sanitizeOrder(createMockOrder({ customer_phone: "1234" }));
    expect(order.customer_phone).toBe("***");
    expect(order.customer_email).toBeUndefined();
  });
});

describe("campus and misc", () => {
  it.each([
    ["Alameda", "pt", "Sala do NEIIST Alameda (Pavilhão de Informática I 3.03)"],
    [" TAGUSPARK ", "en", "NEIIST Room Taguspark (1 - 4.14)"],
    ["oeiras", "en", "NEIIST desk at Oeiras"],
    ["oeiras", "pt", "banca NEIIST em Oeiras"],
    [undefined, "pt", "uma banca NEIIST"],
    [undefined, "en", "a NEIIST desk"],
  ] as const)("getCampusLocation(%j, %s)", (campus, locale, expected) => {
    expect(getCampusLocation(campus, locale)).toBe(expected);
  });

  it("title-cases campus names", () => {
    expect(formatCampus("  tagus   PARK ")).toBe("Tagus Park");
    expect(formatCampus()).toBe("");
  });

  it.each([
    [125, "02:05"],
    [0, "00:00"],
    [-5, "00:00"],
    [3600, "60:00"],
  ])("formatTimer(%s) → %s", (secs, expected) => {
    expect(formatTimer(secs)).toBe(expected);
  });

  it("labels payment methods", () => {
    const dict = { cash: "Numerário", mbway: "MB WAY" } as Record<PaymentMethod, string>;
    expect(getLocalizedPaymentMethods(["cash", "mbway"], dict)).toEqual([
      { id: "cash", label: "Numerário" },
      { id: "mbway", label: "MB WAY" },
    ]);
  });
});
