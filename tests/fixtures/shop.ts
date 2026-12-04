import type { Order, OrderItem } from "@/types/shop/order";
import type { CartItem, Product, ProductVariant } from "@/types/shop/product";

export function createMockProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 1,
    name: "T-shirt NEIIST",
    price: 10,
    images: [],
    product_type: "merchandise",
    channels: ["web", "pos"],
    stock_type: "untracked",
    stock_quantity: null,
    active: true,
    variants: [],
    ...overrides,
  };
}

export function createMockVariant(overrides: Partial<ProductVariant> = {}): ProductVariant {
  return {
    id: 1,
    price_modifier: 0,
    stock_quantity: null,
    active: true,
    options: {},
    label: null,
    ...overrides,
  };
}

export function createMockOrderItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    product_id: 1,
    product_name: "T-shirt NEIIST",
    quantity: 1,
    unit_price: 10,
    total_price: 10,
    status: "pending",
    ...overrides,
  };
}

export function createMockOrder(overrides: Partial<Order> = {}): Order {
  return {
    order_number: "NEI-0001",
    customer_name: "Ana Silva",
    items: [createMockOrderItem()],
    total_amount: 10,
    created_at: "2026-03-10T10:00:00.000Z",
    status: "pending",
    ...overrides,
  };
}

export function createMockCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return { product: createMockProduct(), quantity: 1, ...overrides };
}
