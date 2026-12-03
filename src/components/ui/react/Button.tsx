/** React twin of Button.astro. */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { IconName } from '../icons';
import { buttonClass, cx, type ButtonSize, type ButtonVariant, type ForcedState } from '../variants';
import { Icon } from './Icon';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
	variant?: ButtonVariant;
	size?: ButtonSize;
	icon?: IconName;
	chevron?: boolean;
	block?: boolean;
	state?: ForcedState;
	/** Layout classes only. */
	className?: string;
	children: ReactNode;
}

export function Button({
	variant = 'primary',
	size = 'md',
	icon,
	chevron = false,
	block = false,
	state,
	disabled,
	type = 'button',
	className,
	children,
	...rest
}: ButtonProps) {
	return (
		<button
			type={type}
			className={cx(buttonClass({ variant, size, block, chevron, state }), className)}
			disabled={disabled || state === 'disabled'}
			{...rest}
		>
			{icon && <Icon name={icon} />}
			<span className="btn__label">{children}</span>
			{chevron && <Icon name="chevron-right" className="btn__chevron" />}
		</button>
	);
}
