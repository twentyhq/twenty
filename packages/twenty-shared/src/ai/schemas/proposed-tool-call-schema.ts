import { z } from 'zod';

const proposedToolCallBaseSchema = z.object({
  toolName: z.string(),
  toolLabel: z.string(),
  summary: z.string(),
  arguments: z.record(z.string(), z.unknown()),
  alternativeToolNames: z.array(z.string()).optional(),
});

// Resolved by the server when the call is proposed: the card picks its template from it, and
// currentValues holds the fields an update changes as they were, so a later edit can be detected.
export const proposedToolCallSchema = z.discriminatedUnion('template', [
  proposedToolCallBaseSchema.extend({
    template: z.literal('recordCreate'),
    objectNameSingular: z.string(),
  }),
  proposedToolCallBaseSchema.extend({
    template: z.enum(['recordUpdate', 'recordDelete']),
    objectNameSingular: z.string(),
    recordId: z.string(),
    currentValues: z.record(z.string(), z.unknown()).optional(),
  }),
  proposedToolCallBaseSchema.extend({
    template: z.enum(['email', 'frontComponent']),
  }),
  proposedToolCallBaseSchema.extend({
    template: z.literal('generic'),
    objectNameSingular: z.string().optional(),
  }),
]);
