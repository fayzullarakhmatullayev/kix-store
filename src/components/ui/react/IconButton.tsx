/** React twin of IconButton.astro. */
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
	className?: string;
}

export function IconButton({ icon, label, variant = 'outline', size = 'md', pressed, type = 'button', className, ...rest }: IconButtonProps) {
	return (
		<button type={type} className={cx(iconButtonClass({ variant, size }), className)} aria-label={label} aria-pressed={pressed} {...rest}>
			<Icon name={icon} size={size === 'sm' || variant === 'round' ? 'sm' : 'md'} />
		</button>
	);
}
