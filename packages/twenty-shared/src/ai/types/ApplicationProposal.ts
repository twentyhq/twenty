import type z from 'zod';

import { type applicationProposalSchema } from '@/ai/schemas/application-proposal-schema';

export type ApplicationProposal = z.infer<typeof applicationProposalSchema>;
