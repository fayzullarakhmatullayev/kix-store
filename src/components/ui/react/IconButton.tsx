/** React twin of IconButton.astro. With `href` it renders a link, like the Astro one. */
import type { ButtonHTMLAttributes } from 'react';
import type { IconName } from '../icons';
import { cx, iconButtonClass, type IconButtonSize, type IconButtonVariant } from '../variants';
import { Icon } from './Icon';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> {
	icon: IconName;
	label: string;
	variant?: IconButtonVariant;
	size?: IconButtonSize;
	pressed?: boolean;
	href?: string;
	className?: string;
}

export function IconButton({ icon, label, variant = 'outline', size = 'md', pressed, href, type = 'button', className, ...rest }: IconButtonProps) {
	const classes = cx(iconButtonClass({ variant, size }), className);
	const glyph = <Icon name={icon} size={size === 'sm' || variant === 'round' ? 'sm' : 'md'} />;
	if (href) {
		return (
			<a href={href} className={classes} aria-label={label}>
				{glyph}
			</a>
		);
	}
	return (
		<button type={type} className={classes} aria-label={label} aria-pressed={pressed} {...rest}>
			{glyph}
		</button>
	);
}
