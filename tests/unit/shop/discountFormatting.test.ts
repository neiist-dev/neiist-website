import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type DiscountEmailTemplateData,
  formatDiscountExpiryLabel,
  formatDiscountValueLabel,
  getDefaultDiscountEmailIntroLine,
  renderDiscountCampaignEmailHtml,
  toDiscountEmailVariables,
} from "@/lib/email/templates/discounts";
import { validateDiscount } from "@/utils/shop/discountUtils";

const emailData = (
  overrides: Partial<DiscountEmailTemplateData> = {}
): DiscountEmailTemplateData => ({
  recipientName: "Ana Maria Silva",
  recipientIstid: "ist1123456",
  recipientEmail: "ana@tecnico.pt",
  code: "NEIIST10",
  discountType: "percentage",
  discountValue: 10,
  expiresAt: null,
  introLine: "Olá!",
  ...overrides,
});

describe("formatDiscountValueLabel", () => {
  it.each([
    ["percentage", 10, "10%"],
    ["percentage", 12.5, "12.5%"],
    ["fixed", 5, "€5.00"],
    ["fixed", 2.5, "€2.50"],
    ["fixed", 0, "€0.00"],
  ] as const)("%s %s → %s", (type, value, expected) => {
    expect(formatDiscountValueLabel(type, value)).toBe(expected);
  });
});

describe("formatDiscountExpiryLabel", () => {
  it.each([null, undefined, "", "not a date"])("%j → sem limite", (value) => {
    expect(formatDiscountExpiryLabel(value)).toBe("sem limite");
  });

  it("formats a valid date in pt-PT", () => {
    const iso = new Date(2026, 2, 10, 12, 0).toISOString();
    expect(formatDiscountExpiryLabel(iso)).toBe("10/03/2026");
  });
});

describe("toDiscountEmailVariables", () => {
  it("maps the template data to email variables", () => {
    expect(
      toDiscountEmailVariables(emailData({ discountType: "fixed", discountValue: 5 }))
    ).toEqual({
      name: "Ana Maria Silva",
      istid: "ist1123456",
      email: "ana@tecnico.pt",
      code: "NEIIST10",
      discount: "€5.00",
      discount_value: "5",
      expiry: "sem limite",
      intro_line: "Olá!",
    });
  });

  it("uses empty strings for a missing recipient", () => {
    const vars = toDiscountEmailVariables(
      emailData({
        recipientName: undefined,
        recipientIstid: undefined,
        recipientEmail: undefined,
      })
    );
    expect(vars).toMatchObject({ name: "", istid: "", email: "" });
  });
});

describe("renderDiscountCampaignEmailHtml", () => {
  it("fills in the default intro line", () => {
    const html = renderDiscountCampaignEmailHtml(getDefaultDiscountEmailIntroLine(), emailData());

    expect(html).toContain("Olá Ana Silva!");
    expect(html).toContain("no valor de 10%.");
    expect(html).toContain("Código: <strong>NEIIST10</strong>");
    expect(html).toContain("Expira: sem limite");
    expect(html).not.toMatch(/\{\{.*?\}\}/);
  });

  it("escapes HTML in interpolated values", () => {
    const html = renderDiscountCampaignEmailHtml(
      "Olá {{name}}, código {{code}}",
      emailData({ recipientName: "<script>alert(1)</script>", code: `"X'&Y"` })
    );

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("&quot;X&#39;&amp;Y&quot;");
  });

  it("escapes HTML written in the template itself", () => {
    const html = renderDiscountCampaignEmailHtml('<img src=x onerror="x()">', emailData());

    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=&quot;x()&quot;&gt;");
  });
});

describe("validateDiscount", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stubFetch = (ok: boolean, body: unknown) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok,
      json: () =>
        body === undefined ? Promise.reject(new Error("no body")) : Promise.resolve(body),
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("posts the cart to the encoded code url and parses numeric strings", async () => {
    const fetchMock = stubFetch(true, {
      valid: true,
      discount_type: "fixed",
      discount_value: "5.00",
      discount_amount: "2.499",
    });

    const result = await validateDiscount({
      code: "A B/1",
      cartItems: [{ product_id: 1, quantity: 2 }],
      targetIstid: "",
    });

    expect(result).toEqual({
      valid: true,
      discount_type: "fixed",
      discount_value: 5,
      discount_amount: 2.5,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/shop/discounts/validate/A%20B%2F1");
    expect(JSON.parse(init.body)).toEqual({
      cart_items: [{ product_id: 1, quantity: 2 }],
    });
  });

  it("throws the API error message on a failed response", async () => {
    stubFetch(false, { error: "Código expirado" });
    await expect(validateDiscount({ code: "OLD", cartItems: [] })).rejects.toThrow(
      "Código expirado"
    );
  });

  it("throws a default message when a failed response has no body", async () => {
    stubFetch(false, undefined);
    await expect(validateDiscount({ code: "OLD", cartItems: [] })).rejects.toThrow(
      "Não foi possível validar o código de desconto."
    );
  });

  it("returns invalid when a successful response has no body", async () => {
    stubFetch(true, undefined);
    await expect(validateDiscount({ code: "X", cartItems: [] })).resolves.toEqual({
      valid: false,
      error: "Não foi possível validar o código de desconto.",
    });
  });
});
