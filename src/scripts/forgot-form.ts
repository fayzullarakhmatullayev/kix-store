/**
 * Forgot password (plan 04): validates the email, then sendPasswordReset (src/wix/members/recovery.ts).
 * The confirmation never says whether an account exists.
 */
import { sendPasswordReset } from '../wix/members/recovery';
import { track } from './analytics';
import { hideAlert, setLoading, showAlert, wireValidation } from './auth-form';

export function initForgotForm(form: HTMLFormElement) {
	const validateForm = wireValidation(form);
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const done = form.parentElement?.querySelector<HTMLElement>('[data-reset-sent]');
	let busy = false;

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		if (busy) return;
		hideAlert(form);
		if (!validateForm()) return;
		busy = true;
		setLoading(submit, true);
		const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
		try {
			await sendPasswordReset(email, `${window.location.origin}/sign-in`);
			track('password_reset_requested', {});
			const slot = done?.querySelector<HTMLElement>('[data-reset-email]');
			if (slot) slot.textContent = email;
			form.hidden = true;
			if (done) {
				done.hidden = false;
				done.querySelector<HTMLElement>('a')?.focus();
			}
		} catch (err) {
			console.error('sendRecoveryEmail failed', err);
			showAlert(form, 'error', 'We couldn’t send the reset link right now. Try again in a moment.');
		} finally {
			busy = false;
			setLoading(submit, false);
		}
	});
}
