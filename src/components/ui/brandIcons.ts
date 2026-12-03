/**
 * Official third-party brand logos (simple-icons, CC0), for services Kix uses or links to:
 * social networks, sign-in, payments (AGENTS.md › Brand). Shown unaltered, single color.
 * Add a brand here before using it.
 */
import { siFacebook, siInstagram, siX, siYoutube } from 'simple-icons';

export const brandIcons = {
	instagram: siInstagram,
	x: siX,
	youtube: siYoutube,
	facebook: siFacebook,
} as const;

export type BrandName = keyof typeof brandIcons;
