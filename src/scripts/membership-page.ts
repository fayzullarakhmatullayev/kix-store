/**
 * /membership (plan 14): swaps the hero CTA, the "One account" link and the closing band between
 * the visitor and member states, from the kit's member store, and tracks CTA clicks
 * (`membership_cta_clicked`, no personal data).
 */
import { getMemberState, subscribeMember } from '../wix/members/member-store';
import { track } from './analytics';

type Cta = 'join' | 'sign_in' | 'account';
const CTAS: readonly Cta[] = ['join', 'sign_in', 'account'];

export function initMembershipPage(root: HTMLElement) {
	const welcome = root.querySelector<HTMLElement>('[data-member-welcome]');
	const accountLink = root.querySelector<HTMLAnchorElement>('[data-member-account-link]');
	const band = root.querySelector<HTMLElement>('[data-member-band]');

	const render = () => {
		const { loading, loggedIn, member } = getMemberState();
		const state = loading ? 'loading' : loggedIn ? 'member' : 'visitor';
		root.querySelectorAll<HTMLElement>('[data-member-state]').forEach((n) => (n.hidden = n.dataset.memberState !== state));
		if (band) band.hidden = state !== 'visitor';
		if (state === 'member') {
			const name = member?.firstName?.trim();
			if (welcome) welcome.textContent = name ? `You’re a member, ${name}.` : 'You’re a member.';
			if (accountLink) {
				accountLink.href = '/account';
				accountLink.textContent = 'Your account';
				accountLink.dataset.membershipCta = 'account';
			}
		}
	};
	subscribeMember(render);
	// The store only notifies on changes: read the current state right away.
	render();

	root.addEventListener('click', (event) => {
		const link = (event.target as Element | null)?.closest<HTMLElement>('[data-membership-cta]');
		const cta = link?.dataset.membershipCta as Cta | undefined;
		if (cta && CTAS.includes(cta)) track('membership_cta_clicked', { cta }, { beacon: true });
	});
}
