import { app } from '@wix/astro/builders';

import orderPaidPosthog from './extensions/backend/events/order-paid-posthog/order-paid-posthog.extension.ts';

export default app().use(orderPaidPosthog);