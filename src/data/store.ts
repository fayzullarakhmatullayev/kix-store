/**
 * Store-wide presentation settings (plan 07).
 * STORE_CURRENCY is the Wix site currency, set to USD in plan 06. Wix's product reads carry plain
 * amounts but no currency, so prices are formatted with this. Change it together with the
 * dashboard's currency setting.
 */
export const STORE_CURRENCY = 'USD';

/** "$229", or "$99.50" when there are cents; the design shows whole prices without ".00". */
export function formatPrice(amount: number, currency = STORE_CURRENCY): string {
	const whole = Number.isInteger(amount);
	return new Intl.NumberFormat('en-US', {
		style: 'currency',
		currency,
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: 2,
	}).format(amount);
}
