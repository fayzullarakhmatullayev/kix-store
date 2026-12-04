/**
 * Class names for every primitive, shared by the Astro components and their React twins
 * (src/components/ui/react/) so the two can't drift. Styles live in src/styles/global.css.
 */

export function cx(...parts: Array<string | false | null | undefined>): string {
	return parts.filter(Boolean).join(' ');
}

/** Forces a visual state; used by the design system page to show states side by side. */
export type ForcedState = 'hover' | 'pressed' | 'disabled';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'md' | 'sm';

export interface ButtonClassOptions {
	variant?: ButtonVariant;
	size?: ButtonSize;
	block?: boolean;
	chevron?: boolean;
	state?: ForcedState;
}

export function buttonClass({ variant = 'primary', size = 'md', block, chevron, state }: ButtonClassOptions = {}) {
	return cx(
		'btn',
		`btn--${variant}`,
		size === 'sm' && 'btn--sm',
		block && 'btn--block',
		chevron && 'btn--chevron',
		state && `is-${state}`,
	);
}

export type IconButtonVariant = 'outline' | 'solid' | 'round';
export type IconButtonSize = 'md' | 'sm';

export function iconButtonClass({
	variant = 'outline',
	size = 'md',
}: { variant?: IconButtonVariant; size?: IconButtonSize } = {}) {
	return cx('icon-btn', `icon-btn--${variant}`, size === 'sm' && 'icon-btn--sm');
}

export type BadgeVariant = 'new' | 'sale' | 'info' | 'neutral' | 'success' | 'custom';

export function badgeClass(variant: BadgeVariant = 'neutral') {
	return cx('badge', `badge--${variant}`);
}

export type CornerBadgeVariant = 'new' | 'discount';

export function cornerBadgeClass(variant: CornerBadgeVariant) {
	return cx('corner-badge', `corner-badge--${variant}`);
}

export const swatchClass = 'swatch';
export const sizeOptionClass = 'size-option';
export const sizeGridClass = 'size-grid';
export const stepperClass = 'stepper';
export const thumbClass = 'thumb';
export const thumbStripClass = 'thumb-strip';
export const chipClass = 'chip';
export const fieldClass = 'field';
export const panelClass = 'panel';

export type ProductTone = 'sand' | 'mint' | 'peach' | 'rose';
export type ProductCardLayout = 'stacked' | 'inline';
export type ProductCardRatio = 'tile' | 'wide' | 'square' | 'landscape';
