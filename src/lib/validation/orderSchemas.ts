/**
 * What this file does:
 * Validates order creation and fulfillment transition payloads at the HTTP edge.
 * What calls it:
 * Order and fulfillment route handlers.
 * What it calls:
 * Shared validation primitives and domain enums.
 * One thing a junior engineer would likely get wrong:
 * Trusting client-submitted prices instead of validating only product ids and quantities.
 */

import { fulfillmentStatuses } from "@/domain/models";

import { expectArray, expectEnum, expectInteger, expectObject, expectString, optionalString } from "./common";

export function parseCreateOrderInput(payload: unknown): {
  customerId: string;
  couponCode: string | null;
  shippingAddress: {
    name: string;
    line1: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  notes: string;
} {
  const object = expectObject(payload);
  // ⚠️ SENIOR NOTE: Order inputs intentionally exclude any price fields so clients cannot smuggle discounted totals past the server.
  const items = expectArray(object.items, "items").map((item, index) => {
    const parsedItem = expectObject(item, `items[${index}]`);

    return {
      productId: expectString(parsedItem.productId, `items[${index}].productId`, {
        minLength: 3,
        maxLength: 120,
      }),
      quantity: expectInteger(parsedItem.quantity, `items[${index}].quantity`, {
        min: 1,
        max: 25,
      }),
    };
  });
  const shippingAddress = expectObject(object.shippingAddress, "shippingAddress");

  return {
    customerId: expectString(object.customerId, "customerId", { minLength: 3, maxLength: 120 }),
    couponCode:
      object.couponCode === undefined || object.couponCode === null || object.couponCode === ""
        ? null
        : expectString(object.couponCode, "couponCode", { minLength: 3, maxLength: 30 }).toUpperCase(),
    shippingAddress: {
      name: expectString(shippingAddress.name, "shippingAddress.name", { minLength: 2, maxLength: 120 }),
      line1: expectString(shippingAddress.line1, "shippingAddress.line1", { minLength: 5, maxLength: 160 }),
      city: expectString(shippingAddress.city, "shippingAddress.city", { minLength: 2, maxLength: 80 }),
      state: expectString(shippingAddress.state, "shippingAddress.state", { minLength: 2, maxLength: 40 }),
      postalCode: expectString(shippingAddress.postalCode, "shippingAddress.postalCode", {
        minLength: 4,
        maxLength: 20,
      }),
      country: expectString(shippingAddress.country, "shippingAddress.country", { minLength: 2, maxLength: 2 }),
    },
    items,
    notes: optionalString(object.notes, "notes", { maxLength: 240 }),
  };
}

export function parseFulfillmentInput(payload: unknown): {
  nextStatus: (typeof fulfillmentStatuses)[number];
} {
  const object = expectObject(payload);

  return {
    nextStatus: expectEnum(object.nextStatus, "nextStatus", fulfillmentStatuses),
  };
}
