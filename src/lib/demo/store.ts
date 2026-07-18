/**
 * What this file does:
 * Hosts the zero-install demo data store used by repositories instead of a real database.
 * What calls it:
 * Every repository imports `getStore()` to read or mutate the current in-memory records.
 * What it calls:
 * Domain model types and built-in `crypto.randomUUID`.
 * One thing a junior engineer would likely get wrong:
 * Returning shared object references and letting unrelated code mutate records without going through repository methods.
 */

import type {
  AddressSnapshot,
  AuditLog,
  Coupon,
  Order,
  OrderItem,
  Product,
  Refund,
  Session,
  User,
} from "@/domain/models";

function nowIso(): string {
  return new Date().toISOString();
}

function orderItems(products: Product[], quantities: Record<string, number>): OrderItem[] {
  return products
    .filter((product) => quantities[product.id])
    .map((product) => {
      const quantity = quantities[product.id];

      return {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity,
        unitPriceCents: product.unitPriceCents,
        lineTotalCents: product.unitPriceCents * quantity,
      };
    });
}

function createAddress(name: string, city: string): AddressSnapshot {
  return {
    name,
    line1: "100 Market Street",
    city,
    state: "CA",
    postalCode: "94105",
    country: "US",
  };
}

type DemoStore = {
  users: User[];
  sessions: Session[];
  products: Product[];
  coupons: Coupon[];
  orders: Order[];
  refunds: Refund[];
  auditLogs: AuditLog[];
};

function createDemoStore(): DemoStore {
  const users: User[] = [
    {
      id: "user_admin",
      name: "Ada Admin",
      email: "ada@market.dev",
      role: "ADMIN",
      password: "demo-admin",
    },
    {
      id: "user_ops",
      name: "Owen Operations",
      email: "owen@market.dev",
      role: "OPERATIONS",
      password: "demo-ops",
    },
    {
      id: "user_finance",
      name: "Farah Finance",
      email: "farah@market.dev",
      role: "FINANCE",
      password: "demo-finance",
    },
    {
      id: "user_warehouse",
      name: "Willa Warehouse",
      email: "willa@market.dev",
      role: "WAREHOUSE",
      password: "demo-warehouse",
    },
    {
      id: "user_customer_alex",
      name: "Alex Carter",
      email: "alex@example.com",
      role: "CUSTOMER",
      password: "demo-customer",
    },
    {
      id: "user_customer_blair",
      name: "Blair Morgan",
      email: "blair@example.com",
      role: "CUSTOMER",
      password: "demo-customer",
    },
  ];

  const products: Product[] = [
    {
      id: "prod_keyboard",
      sku: "KEY-001",
      name: "Studio Keyboard",
      unitPriceCents: 12900,
    },
    {
      id: "prod_mouse",
      sku: "MOU-021",
      name: "Precision Mouse",
      unitPriceCents: 7900,
    },
    {
      id: "prod_dock",
      sku: "DOC-144",
      name: "Travel Dock",
      unitPriceCents: 15900,
    },
  ];

  const coupons: Coupon[] = [
    {
      id: "coupon_launch15",
      code: "LAUNCH15",
      type: "PERCENT",
      amount: 15,
      minSubtotalCents: 15000,
      usageLimit: 25,
      usedCount: 1,
      active: true,
      applicableProductIds: null,
    },
    {
      id: "coupon_dock50",
      code: "DOCK50",
      type: "FIXED",
      amount: 5000,
      minSubtotalCents: 10000,
      usageLimit: 10,
      usedCount: 0,
      active: true,
      applicableProductIds: ["prod_dock"],
    },
  ];

  const alexOrderItems = orderItems(products, {
    prod_keyboard: 1,
    prod_mouse: 1,
  });
  const blairOrderItems = orderItems(products, {
    prod_dock: 1,
    prod_mouse: 1,
  });

  const orders: Order[] = [
    {
      id: "order_1001",
      number: "ORD-1001",
      customerId: "user_customer_alex",
      status: "PACKED",
      fulfillmentStatus: "PACKED",
      couponId: "coupon_launch15",
      couponSnapshot: {
        code: "LAUNCH15",
        type: "PERCENT",
        amount: 15,
        discountCents: 3120,
      },
      items: alexOrderItems,
      subtotalCents: 20800,
      discountCents: 3120,
      shippingCents: 1200,
      totalCents: 18880,
      refundedCents: 0,
      paymentCaptured: true,
      shippingAddress: createAddress("Alex Carter", "San Francisco"),
      notes: "Gift wrap requested.",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
    {
      id: "order_1002",
      number: "ORD-1002",
      customerId: "user_customer_blair",
      status: "SHIPPED",
      fulfillmentStatus: "SHIPPED",
      couponId: null,
      couponSnapshot: null,
      items: blairOrderItems,
      subtotalCents: 23800,
      discountCents: 0,
      shippingCents: 1800,
      totalCents: 25600,
      refundedCents: 0,
      paymentCaptured: true,
      shippingAddress: createAddress("Blair Morgan", "Oakland"),
      notes: "Leave package with front desk.",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
  ];

  const refunds: Refund[] = [
    {
      id: "refund_2001",
      orderId: "order_1002",
      status: "REQUESTED",
      amountCents: 7900,
      reason: "Customer reported accessory mismatch.",
      requestedByUserId: "user_customer_blair",
      approvedByUserId: null,
      executedByUserId: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: crypto.randomUUID(),
      entityType: "ORDER",
      entityId: "order_1001",
      action: "seeded",
      actorUserId: "user_admin",
      summary: "Seeded sample packed order.",
      createdAt: nowIso(),
    },
    {
      id: crypto.randomUUID(),
      entityType: "REFUND",
      entityId: "refund_2001",
      action: "seeded",
      actorUserId: "user_customer_blair",
      summary: "Seeded requested refund for training flows.",
      createdAt: nowIso(),
    },
  ];

  return {
    users,
    sessions: [],
    products,
    coupons,
    orders,
    refunds,
    auditLogs,
  };
}

const globalStore = globalThis as typeof globalThis & {
  __MARKETPLACE_DEMO_STORE__?: DemoStore;
};

export function getStore(): DemoStore {
  if (!globalStore.__MARKETPLACE_DEMO_STORE__) {
    globalStore.__MARKETPLACE_DEMO_STORE__ = createDemoStore();
  }

  return globalStore.__MARKETPLACE_DEMO_STORE__;
}

export function cloneRecord<T>(value: T): T {
  return structuredClone(value);
}

export function resetStore(): void {
  globalStore.__MARKETPLACE_DEMO_STORE__ = createDemoStore();
}
