// Orders (plan 13): one mapper from a Wix eCom order to a plain, serializable DTO, shared by the
// thank-you page (Get Order, called in the browser as the visitor or member who placed it) and the
// account orders endpoint (Search Orders, elevated on the server after checking the caller).
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/get-order.md
// docs: https://dev.wix.com/docs/api-reference/business-solutions/e-commerce/orders/orders/search-orders.md
import { orders as ordersModule } from "@wix/ecom";
import { wixModule } from "../sdk";
import { imgSrc } from "../media";
import type { Raw } from "./catalog-core";

export interface OrderLine {
  id: string;
  name: string;
  imageUrl: string;
  quantity: number;
  /** Unit price, formatted by Wix. */
  price: string;
  /** Line total after tax, formatted by Wix. */
  total: string;
  /** "Color: Cloud White", "Size: 9", "Design code: KX-…" */
  descriptionLines: string[];
  /** The line's design code, when it carries one. */
  designCode: string | null;
}

export interface Order {
  id: string;
  number: string;
  /** ISO date. */
  createdAt: string;
  paymentStatus: string;
  /** The payment status in words: "Paid", "Awaiting payment"… */
  paymentLabel: string;
  currency: string;
  subtotal: string;
  shipping: string;
  /** Shipping cost nothing. */
  shippingFree: boolean;
  discount: string | null;
  tax: string | null;
  total: string;
  itemCount: number;
  lines: OrderLine[];
}

const PAYMENT_LABELS: Record<string, string> = {
  PAID: "Paid",
  NOT_PAID: "Awaiting payment",
  PENDING: "Payment pending",
  PENDING_MERCHANT: "Payment pending",
  PARTIALLY_PAID: "Partly paid",
  PARTIALLY_REFUNDED: "Partly refunded",
  FULLY_REFUNDED: "Refunded",
  CANCELED: "Canceled",
  DECLINED: "Payment declined",
};

const DESIGN_LABEL = "Design code";

const text = (t: Raw | null | undefined): string => (t?.translated ?? t?.original ?? "") as string;

function lineDescriptions(line: Raw): string[] {
  const out: string[] = [];
  for (const d of (line.descriptionLines ?? []) as Raw[]) {
    const name = text(d.name);
    const value = text(d.plainText) || text(d.colorInfo);
    if (name && value) out.push(`${name}: ${value}`);
  }
  // Text modifiers (the design code) live in modifierGroups, not in descriptionLines.
  for (const g of (line.modifierGroups ?? []) as Raw[]) {
    for (const m of (g.modifiers ?? []) as Raw[]) {
      const entry = `${text(m.label) || text(g.name)}: ${text(m.details)}`;
      if (text(m.details) && !out.includes(entry)) out.push(entry);
    }
  }
  return out;
}

const formatted = (p: Raw | null | undefined): string => (p?.formattedAmount ?? "") as string;
const nonZero = (p: Raw | null | undefined): string | null => (p && Number(p.amount) > 0 ? formatted(p) : null);

/** A Wix order as a serializable DTO. */
export function toOrder(raw: Raw): Order {
  const lines: OrderLine[] = ((raw.lineItems ?? []) as Raw[]).map((l) => {
    const descriptionLines = lineDescriptions(l);
    const code = descriptionLines.find((d) => d.startsWith(`${DESIGN_LABEL}: `));
    return {
      id: String(l._id ?? ""),
      name: text(l.productName),
      imageUrl: l.image ? imgSrc(l.image, 200, 200) : "",
      quantity: Number(l.quantity ?? 0),
      price: formatted(l.price),
      total: formatted(l.totalPriceAfterTax) || formatted(l.price),
      descriptionLines,
      designCode: code ? code.slice(DESIGN_LABEL.length + 2) : null,
    };
  });
  const s = (raw.priceSummary ?? {}) as Raw;
  const created = raw._createdDate ?? raw.createdDate;
  const status = String(raw.paymentStatus ?? "UNSPECIFIED");
  return {
    id: String(raw._id ?? ""),
    number: String(raw.number ?? ""),
    createdAt: created ? new Date(created).toISOString() : "",
    paymentStatus: status,
    paymentLabel: PAYMENT_LABELS[status] ?? "Processing",
    currency: String(raw.currency ?? ""),
    subtotal: formatted(s.subtotal),
    shipping: formatted(s.shipping),
    shippingFree: !(Number(s.shipping?.amount) > 0),
    discount: nonZero(s.discount),
    tax: nonZero(s.tax),
    total: formatted(s.total),
    itemCount: lines.reduce((n, l) => n + l.quantity, 0),
    lines,
  };
}

/** Read one order as the caller. Wix returns it only to the visitor or member who placed it. */
export async function getOrder(id: string): Promise<Order> {
  const raw = await wixModule(ordersModule).getOrder(id);
  return toOrder(raw as Raw);
}
