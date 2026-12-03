/**
 * Save the signed-in member's own first and last name (plan 04).
 *
 * Update Member needs the Manage Members scope (wix-docs › Members › Update Member), so it runs
 * elevated here, following the kit's pattern (shared/capabilities/media-upload endpoint):
 *   1. same-origin JSON only (the project sets security.checkOrigin: false, and Wix's session
 *      cookie is SameSite=None, so cross-site form posts are refused here);
 *   2. the caller is read server-side with members.getCurrentMember() — not a member → 401,
 *      before anything is elevated;
 *   3. the input is exactly { firstName, lastName }, trimmed, 1–50 characters each;
 *   4. one elevated call, always on the caller's own member id. The browser can't choose whose
 *      record changes.
 */
import type { APIRoute } from 'astro';
import { auth } from '@wix/essentials';
import { members } from '@wix/members';

export const prerender = false;

const elevatedUpdateMember = auth.elevate(members.updateMember);

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

function sameOrigin(request: Request, url: URL): boolean {
	if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
	const origin = request.headers.get('origin');
	const forwarded = request.headers.get('x-wix-forwarded-url');
	const publicOrigin = forwarded && URL.canParse(forwarded) ? new URL(forwarded).origin : url.origin;
	return origin === null || origin === publicOrigin || origin === url.origin;
}

const cleanName = (v: unknown): string | null => {
	if (typeof v !== 'string') return null;
	const t = v.trim().replace(/\s+/g, ' ');
	return t.length >= 1 && t.length <= 50 ? t : null;
};

export const POST: APIRoute = async ({ request, url }) => {
	if (!sameOrigin(request, url)) return json({ error: 'Forbidden' }, 403);
	if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ error: 'Expected JSON' }, 415);

	let body: { firstName?: unknown; lastName?: unknown };
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Expected JSON' }, 400);
	}
	const firstName = cleanName(body?.firstName);
	const lastName = cleanName(body?.lastName);
	if (!firstName || !lastName) return json({ error: 'Enter a first and last name, up to 50 characters each.' }, 400);

	let memberId: string | undefined;
	try {
		const { member } = await members.getCurrentMember();
		memberId = member?._id ?? undefined;
	} catch {
		memberId = undefined;
	}
	if (!memberId) return json({ error: 'Sign in to update your name.' }, 401);

	try {
		await elevatedUpdateMember(memberId, { contact: { firstName, lastName } });
	} catch (err) {
		console.error('updateMember failed', err);
		return json({ error: 'We couldn’t save your name right now. Try again.' }, 502);
	}
	return json({ ok: true, firstName, lastName });
};
