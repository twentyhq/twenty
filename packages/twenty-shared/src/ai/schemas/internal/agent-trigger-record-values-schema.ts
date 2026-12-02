import { z } from 'zod';

export const agentTriggerRecordValuesSchema = z.record(z.string(), z.json());
