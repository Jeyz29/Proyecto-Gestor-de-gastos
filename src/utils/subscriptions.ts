import type { Subscription } from '../types/index.ts';

/**
 * Devuelve el monto vigente en USD de una suscripción para un mes dado (YYYY-MM),
 * respetando el historial de precios por fecha de vigencia.
 */
export function getSubscriptionAmountForMonth(
  sub: Subscription,
  yearMonth: string
): number {
  const history = sub.price_history;
  if (!history || history.length === 0) {
    return sub.amount;
  }

  const sorted = [...history].sort((a, b) =>
    a.effective_from.localeCompare(b.effective_from)
  );

  let matched: number | null = null;
  for (const point of sorted) {
    if (point.effective_from <= yearMonth) {
      matched = point.amount;
    } else {
      break;
    }
  }

  return matched !== null ? matched : sorted[0].amount;
}

/**
 * Devuelve la cuota mensual equivalente en USD de una suscripción para un mes dado (YYYY-MM).
 */
export function getSubscriptionMonthlyShareForMonth(
  sub: Subscription,
  yearMonth: string
): number {
  const amt = getSubscriptionAmountForMonth(sub, yearMonth);
  return sub.billing_cycle === 'annual' ? amt / 12 : amt;
}
