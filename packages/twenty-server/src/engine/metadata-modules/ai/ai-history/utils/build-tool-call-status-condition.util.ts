import { Raw } from 'typeorm';

export const buildToolCallStatusCondition = (status: string) =>
  Raw((alias) => `${alias} @> :toolCallStatus::jsonb`, {
    toolCallStatus: JSON.stringify({ result: { status } }),
  });
