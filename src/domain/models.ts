/**
 * What this file does:
 * Defines the application's domain types, enums, and safe API-facing shapes.
 * What calls it:
 * Repositories, services, route handlers, server components, and docs all import these types.
 * What it calls:
 * Nothing. This is a pure type module.
 * One thing a junior engineer would likely get wrong:
 * Mixing persistence-only fields and API response fields until the domain model becomes impossible to reason about.
 */

export const roles = [
  "ADMIN",
  "OPERATIONS",
  "SUPPORT",
  "WAREHOUSE",
  "FINANCE",
  "CUSTOMER",
] as const;

export type Role = (typeof roles)[number];

export const orderStatuses = [
  "CONFIRMED",
  "READY_TO_PICK",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

export const fulfillmentStatuses = [
  "UNFULFILLED",
  "PICKING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
] as const;

export type FulfillmentStatus = (typeof fulfillmentStatuses)[number];

export const refundStatuses = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "EXECUTED",
] as const;

export type RefundStatus = (typeof refundStatuses)[number];

export const couponTypes = ["PERCENT", "FIXED"] as const;
export type CouponType = (typeof couponTypes)[number];

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  password: string;
};

export type Session = {
  id: string;
  token: string;
  userId: string;
  expiresAt: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  unitPriceCents: number;
};

export type Coupon = {
  id: string;
  code: string;
  type: CouponType;
  amount: number;
  minSubtotalCents: number;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  applicableProductIds: string[] | null;
};

export type OrderItem = {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type AddressSnapshot = {
  name: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

export type CouponSnapshot = {
  code: string;
  type: CouponType;
  amount: number;
  discountCents: number;
};

export type Order = {
  id: string;
  number: string;
  customerId: string;
  status: OrderStatus;
  fulfillmentStatus: FulfillmentStatus;
  // ⚠️ SENIOR NOTE: Orders keep pricing snapshots so later product or coupon edits do not silently rewrite historical totals.
  couponId: string | null;
  couponSnapshot: CouponSnapshot | null;
  items: OrderItem[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  refundedCents: number;
  paymentCaptured: boolean;
  shippingAddress: AddressSnapshot;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Refund = {
  id: string;
  orderId: string;
  status: RefundStatus;
  amountCents: number;
  reason: string;
  requestedByUserId: string;
  approvedByUserId: string | null;
  executedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuditLog = {
  id: string;
  entityType: "ORDER" | "COUPON" | "REFUND" | "SESSION";
  entityId: string;
  action: string;
  actorUserId: string;
  summary: string;
  createdAt: string;
};

export type DashboardSnapshot = {
  actor: SafeUser;
  orders: SafeOrder[];
  coupons: Coupon[];
  refunds: SafeRefund[];
  products: Product[];
  customers: SafeUser[];
  metrics: {
    orderCount: number;
    openRefundCount: number;
    grossRevenueCents: number;
    refundedCents: number;
  };
};

export type SafeUser = Omit<User, "password">;

export type SafeOrder = Order & {
  customerName: string;
  customerEmail: string;
};

export type SafeRefund = Refund & {
  orderNumber: string;
  customerName: string;
};

export type SessionActor = SafeUser;
