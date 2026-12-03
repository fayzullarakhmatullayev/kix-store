/** React twin of Icon.astro: same names (../icons.ts), same classes. */
import {
	Bookmark,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Eye,
	EyeOff,
	Gift,
	Heart,
	ImageOff,
	LayoutGrid,
	Menu,
	Minus,
	PackageCheck,
	Plus,
	Rotate3d,
	RotateCw,
	Search,
	Share,
	ShieldCheck,
	ShoppingBag,
	SquarePen,
	Star,
	Truck,
	User,
	X,
	type LucideIcon,
} from 'lucide-react';
import type { IconName } from '../icons';
import { cx } from '../variants';

const icons: Record<IconName, LucideIcon> = {
	search: Search,
	user: User,
	bag: ShoppingBag,
	heart: Heart,
	menu: Menu,
	grid: LayoutGrid,
	'chevron-left': ChevronLeft,
	'chevron-right': ChevronRight,
	'chevron-up': ChevronUp,
	'chevron-down': ChevronDown,
	plus: Plus,
	minus: Minus,
	close: X,
	edit: SquarePen,
	'package-check': PackageCheck,
	truck: Truck,
	shield: ShieldCheck,
	returns: RotateCw,
	gift: Gift,
	star: Star,
	share: Share,
	bookmark: Bookmark,
	eye: Eye,
	'eye-off': EyeOff,
	'rotate-3d': Rotate3d,
	'image-off': ImageOff,
};

export interface IconProps {
	name: IconName;
	size?: 'md' | 'sm';
	label?: string;
	className?: string;
}

export function Icon({ name, size = 'md', label, className }: IconProps) {
	const Lucide = icons[name];
	return (
		<Lucide
			className={cx('icon', size === 'sm' && 'icon--sm', className)}
			aria-hidden={label ? undefined : true}
			aria-label={label}
			role={label ? 'img' : undefined}
		/>
	);
}
