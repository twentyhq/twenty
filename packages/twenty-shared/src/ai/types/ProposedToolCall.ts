import type z from 'zod';

import { type proposedToolCallSchema } from '@/ai/schemas/proposed-tool-call-schema';

export type ProposedToolCall = z.infer<typeof proposedToolCallSchema>;
