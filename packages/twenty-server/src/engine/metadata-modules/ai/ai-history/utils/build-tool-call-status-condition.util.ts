import { Raw } from 'typeorm';

let toolCallStatusParameterSequence = 0;

export const buildToolCallStatusCondition = (status: string) => {
  const parameterName = `toolCallStatus${toolCallStatusParameterSequence++}`;

  return Raw((alias) => `${alias}->'result'->>'status' = :${parameterName}`, {
    [parameterName]: status,
  });
};
