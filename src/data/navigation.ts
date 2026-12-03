import type { NavLink } from '../components/ui/SiteHeader.astro';

/** Main navigation, shared by every page's header. */
export const navLinks: NavLink[] = [
	{ label: 'Men', href: '/category/men' },
	{ label: 'Women', href: '/category/women' },
	{ label: 'Kids', href: '/category/kids' },
	{ label: 'Customize', href: '/customize' },
	{ label: 'Membership', href: '/membership' },
];
