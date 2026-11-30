import { type z } from 'zod';

import { type sessionSchema } from '../validation-schemas/sessionSchema';

export type Session = z.infer<typeof sessionSchema>;
