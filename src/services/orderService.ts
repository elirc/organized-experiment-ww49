/**
 * What this file does:
 * Handles order listing, creation, and cancellation while keeping pricing and authorization on the server.
 * What calls it:
 * Dashboard pages, order routes, and tests.
 * What it calls:
 * Order, product, coupon, and user repositories plus authorization and audit helpers.
 * One thing a junior engineer would likely get wrong:
 * Letting the UI choose totals or order statuses instead of deriving them from server-side rules.
 */

import type {
  AddressSnapshot,
  Order,
  OrderItem,
  SafeOrder,
  SessionActor,
} from "@/domain/models";
import {
  assertCanCancelOrders,
  assertCanCreateOrders,
  assertCanReadOrder,
  canReadOrder,
} from "@/lib/auth/authorize";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { sumCents } from "@/lib/money";
import { couponsRepository } from "@/repositories/couponsRepository";
import { ordersRepository } from "@/repositories/ordersRepository";
import { productsRepository } from "@/repositories/productsRepository";
import { usersRepository } from "@/repositories/usersRepository";
import { auditService } from "@/services/auditService";
import { couponService } from "@/services/couponService";

function buildOrderItems(
  requestedItems: Array<{ productId: string; quantity: number }>,
): { products: ReturnType<typeof productsRepository.findMany>; items: OrderItem[]; subtotalCents: number } {
  const products = productsRepository.findMany(requestedItems.map((item) => item.productId));

  if (products.length !== requestedItems.length) {
    throw new ValidationError("One or more products do not exist.");
  }

  const items = requestedItems.map((requestedItem) => {
    const product = products.find((candidate) => candidate.id === requestedItem.productId);

    if (!product) {
      throw new ValidationError("Product lookup failed.");
    }

    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      quantity: requestedItem.quantity,
      unitPriceCents: product.unitPriceCents,
      lineTotalCents: product.unitPriceCents * requestedItem.quantity,
    };
  });

  return {
    products,
    items,
    subtotalCents: sumCents(items.map((item) => item.lineTotalCents)),
  };
}

function nextOrderNumber(): string {
  return `ORD-${1000 + ordersRepository.list().length + 1}`;
}

export const orderService = {
  listOrders(actor: SessionActor): SafeOrder[] {
    const orders = ordersRepository.list();

    if (actor.role === "CUSTOMER") {
      return orders.filter((order) => canReadOrder(actor, order));
    }

    return orders;
  },

  getOrder(actor: SessionActor, orderId: string): SafeOrder {
    const order = ordersRepository.findSafeById(orderId);

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    assertCanReadOrder(actor, order);
    return order;
  },

  createOrder(
    actor: SessionActor,
    input: {
      customerId: string;
      couponCode: string | null;
      shippingAddress: AddressSnapshot;
      items: Array<{ productId: string; quantity: number }>;
      notes: string;
    },
  ): Order {
    assertCanCreateOrders(actor);

    const customer = usersRepository.findById(input.customerId);

    if (!customer || customer.role !== "CUSTOMER") {
      throw new ValidationError("Orders can only be created for customer accounts.");
    }

    const { products, items, subtotalCents } = buildOrderItems(input.items);
    const couponSnapshot = input.couponCode
      ? couponService.evaluateCoupon(input.couponCode, products, subtotalCents)
      : null;
    const shippingCents = subtotalCents >= 20_000 ? 0 : 1_200;
    const order: Order = {
      id: crypto.randomUUID(),
      number: nextOrderNumber(),
      customerId: input.customerId,
      status: "CONFIRMED",
      fulfillmentStatus: "UNFULFILLED",
      couponId: couponSnapshot?.couponId ?? null,
      couponSnapshot: couponSnapshot
        ? {
            code: couponSnapshot.code,
            type: couponSnapshot.type,
            amount: couponSnapshot.amount,
            discountCents: couponSnapshot.discountCents,
          }
        : null,
      items,
      subtotalCents,
      discountCents: couponSnapshot?.discountCents ?? 0,
      shippingCents,
      totalCents: subtotalCents - (couponSnapshot?.discountCents ?? 0) + shippingCents,
      refundedCents: 0,
      paymentCaptured: true,
      shippingAddress: input.shippingAddress,
      notes: input.notes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    ordersRepository.create(order);

    if (order.couponId) {
      couponsRepository.incrementUsage(order.couponId);
    }

    auditService.record({
      entityType: "ORDER",
      entityId: order.id,
      action: "created",
      actorUserId: actor.id,
      summary: `${actor.name} created order ${order.number} for ${customer.name}.`,
    });

    return order;
  },

  cancelOrder(actor: SessionActor, orderId: string): Order {
    assertCanCancelOrders(actor);
    const order = ordersRepository.findById(orderId);

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    if (order.fulfillmentStatus === "SHIPPED" || order.fulfillmentStatus === "DELIVERED") {
      throw new ConflictError("Shipped orders cannot be canceled.");
    }

    const updatedOrder: Order = {
      ...order,
      status: "CANCELED",
      fulfillmentStatus: "CANCELED",
      updatedAt: new Date().toISOString(),
    };

    // ⚠️ SENIOR NOTE: Cancellation rules often branch by payment state, inventory reservations, and shipment handoff. Keep them centralized here.
    ordersRepository.update(updatedOrder);

    auditService.record({
      entityType: "ORDER",
      entityId: updatedOrder.id,
      action: "canceled",
      actorUserId: actor.id,
      summary: `${actor.name} canceled order ${updatedOrder.number}.`,
    });

    return updatedOrder;
  },
};
