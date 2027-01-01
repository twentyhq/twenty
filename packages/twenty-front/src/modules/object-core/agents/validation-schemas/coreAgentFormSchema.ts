import { t } from '@lingui/core/macro';
import {
  agentHumanReviewSchema,
  modelConfigurationSchema,
} from 'twenty-shared/ai';
import { z } from 'zod';
import { zodNonEmptyString } from '~/types/ZodNonEmptyString';

export const coreAgentFormSchema = z.object({
  name: z.string().optional(),
  label: zodNonEmptyString,
  description: z.string().nullish(),
  icon: z.string().optional(),
  avatarColor: z.string().nullish(),
  avatarShape: z.string().nullish(),
  avatarFace: z.string().nullish(),
  modelId: z.string().min(1, { error: () => t`Model is required` }),
  prompt: zodNonEmptyString,
  modelConfiguration: modelConfigurationSchema.optional(),
  humanReview: agentHumanReviewSchema.nullable(),
});

export type CoreAgentFormValues = z.infer<typeof coreAgentFormSchema>;
