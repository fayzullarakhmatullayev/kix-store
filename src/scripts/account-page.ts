/**
 * /account (plan 04): renders the kit's member store into four states, saves the name a new member
 * typed at sign up (sessionStorage, once), and lets the member edit their name and sign out.
 * Names are saved through /api/account/name (elevated, caller-checked server endpoint).
 */
import { getMemberState, logout, refreshMember, subscribeMember } from '../wix/members/member-store';
import { PENDING_NAME_KEY, hideAlert, setLoading, showAlert, wireValidation } from './auth-form';
import { fillAvatar } from './account-menu';
import { resetAnalytics, track } from './analytics';

type State = 'loading' | 'visitor' | 'member' | 'noprofile';

async function saveName(firstName: string, lastName: string): Promise<{ ok: boolean; error?: string }> {
	const res = await fetch('/api/account/name', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify({ firstName, lastName }),
		credentials: 'same-origin',
	});
	const body = (await res.json().catch(() => ({}))) as { error?: string };
	return res.ok ? { ok: true } : { ok: false, error: body.error ?? 'We couldn’t save your name right now. Try again.' };
}

function formatSince(iso: string): string {
	if (!iso) return '';
	const d = new Date(`${iso}T00:00:00`);
	return Number.isNaN(d.getTime()) ? '' : `Member since ${d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
}

export function initAccountPage(root: HTMLElement) {
	const show = (state: State) =>
		root.querySelectorAll<HTMLElement>('[data-account-state]').forEach((el) => (el.hidden = el.dataset.accountState !== state));
	const form = root.querySelector<HTMLFormElement>('form[data-name-form]')!;
	const save = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const validate = wireValidation(form);
	const first = form.querySelector<HTMLInputElement>('#ac-first-name')!;
	const last = form.querySelector<HTMLInputElement>('#ac-last-name')!;
	let filledFor = '';
	let pendingTried = false;

	const savePendingName = async () => {
		pendingTried = true;
		let pending: { firstName?: string; lastName?: string } | null = null;
		try {
			pending = JSON.parse(sessionStorage.getItem(PENDING_NAME_KEY) ?? 'null');
		} catch {
			pending = null;
		}
		if (!pending?.firstName || !pending?.lastName) return;
		const result = await saveName(pending.firstName, pending.lastName);
		sessionStorage.removeItem(PENDING_NAME_KEY);
		if (result.ok) {
			showAlert(form, 'info', 'Welcome to Kix. We saved your name.');
			await refreshMember();
		} else {
			showAlert(form, 'error', result.error ?? 'We couldn’t save your name.');
		}
	};

	subscribeMember(() => {
		const { loading, loggedIn, member } = getMemberState();
		if (loading) return show('loading');
		if (!loggedIn) return show('visitor');
		if (!member) return show('noprofile');
		show('member');
		const name = member.displayName || 'Member';
		fillAvatar(root.querySelector('[data-account-state="member"]')!, name, member.photoUrl);
		root.querySelector<HTMLElement>('[data-member-name]')!.textContent = name;
		root.querySelector<HTMLElement>('[data-member-email]')!.textContent = member.loginEmail;
		root.querySelector<HTMLElement>('[data-member-since]')!.textContent = formatSince(member.memberSince);
		// Fill the name fields once per member (don't overwrite what they're typing).
		if (filledFor !== member.id) {
			filledFor = member.id;
			first.value = member.firstName;
			last.value = member.lastName;
		}
		if (!pendingTried) void savePendingName();
	});

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		hideAlert(form);
		if (!validate()) return;
		setLoading(save, true);
		try {
			const result = await saveName(first.value.trim(), last.value.trim());
			if (result.ok) {
				showAlert(form, 'info', 'Saved.');
				filledFor = '';
				await refreshMember();
			} else showAlert(form, 'error', result.error ?? 'We couldn’t save your name.');
		} catch {
			showAlert(form, 'error', 'We couldn’t reach Kix right now. Check your connection and try again.');
		} finally {
			setLoading(save, false);
		}
	});

	root.querySelectorAll<HTMLButtonElement>('[data-signout]').forEach((b) =>
		b.addEventListener('click', () => {
			setLoading(b, true);
			track('signed_out', { from: 'account' }, { beacon: true });
			resetAnalytics();
			void logout('/');
		}),
	);
}
