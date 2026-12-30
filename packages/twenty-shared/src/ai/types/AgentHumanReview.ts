import { type z } from 'zod';

import { type agentHumanReviewSchema } from '@/ai/schemas/internal/agent-human-review-schema';

export type AgentHumanReview = z.infer<typeof agentHumanReviewSchema>;
