/** Same-site path to return to after sign-in (`?returnTo=`), or the account page. Never an absolute URL. */
export function safeReturnTo(url: URL, fallback = '/account'): string {
	const value = url.searchParams.get('returnTo');
	return value && value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}

/** Wix Members' Google sign-in (the @wix/astro built-in route; the provider is enabled in the dashboard). */
export function googleSignInHref(returnTo: string): string {
	return `/api/auth/login?idp=google&returnToUrl=${encodeURIComponent(returnTo)}`;
}
