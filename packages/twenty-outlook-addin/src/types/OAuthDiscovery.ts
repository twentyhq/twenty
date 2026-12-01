import { type z } from 'zod';

import { type oauthDiscoverySchema } from '../validation-schemas/oauthDiscoverySchema';

export type OAuthDiscovery = z.infer<typeof oauthDiscoverySchema>;
