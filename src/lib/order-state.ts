import { OrderStatus } from "@/models/Order";
import { UserRole } from "@/models/User";

const ALLOWED_TRANSITIONS: Record<
  OrderStatus,
  Partial<Record<OrderStatus, UserRole[]>>
> = {
  confirmed: {
    preparing: ["farmer", "admin"],
    ready: ["farmer", "admin"],
    cancelled: ["farmer", "buyer", "admin"],
  },
  preparing: {
    ready: ["farmer", "admin"],
    cancelled: ["farmer", "admin"],
  },
  ready: {
    collected: ["farmer", "admin"],
    completed: ["farmer", "admin"],
    cancelled: ["farmer", "admin"],
  },
  collected: {
    completed: ["farmer", "admin"],
  },
  completed: {},
  cancelled: {},
};

/**
 * Checks whether an actor with `role` can transition an order from `from` to `to`.
 */
export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
  role: UserRole
): boolean {
  if (from === to) return false;
  const allowedRoles = ALLOWED_TRANSITIONS[from]?.[to];
  if (!allowedRoles) return false;
  return allowedRoles.includes(role);
}

/**
 * Returns true if cancelling an order from `currentStatus` is eligible for stock restoration.
 */
export function isEligibleForStockRestoration(
  currentStatus: OrderStatus,
  stockRestored: boolean
): boolean {
  return (
    !stockRestored &&
    (currentStatus === "confirmed" ||
      currentStatus === "preparing" ||
      currentStatus === "ready")
  );
}
