type EmptyValueCondition = { is: 'NULL' } | { eq: '' };

export const buildEmptyFieldFilter = (
  toFieldFilter: (condition: EmptyValueCondition) => Record<string, unknown>,
): Record<string, unknown> => ({
  or: [toFieldFilter({ is: 'NULL' }), toFieldFilter({ eq: '' })],
});
