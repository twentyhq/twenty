import { DATABASE_CRUD_OPERATIONS } from 'twenty-shared/ai';

export const getToolMetricName = (toolName: string): string => {
  const operation = DATABASE_CRUD_OPERATIONS.find(
    (crudOperation) =>
      toolName === crudOperation || toolName.startsWith(`${crudOperation}_`),
  );

  return operation ?? toolName;
};
