const RECORDS_PERMISSION_KEYS = [
  'canReadAllRecords',
  'canCreateAllRecords',
  'canUpdateAllRecords',
  'canSoftDeleteAllRecords',
  'canDestroyAllRecords',
] as const;

type RecordsPermissionsInput = Partial<
  Record<(typeof RECORDS_PERMISSION_KEYS)[number], boolean | null>
>;

// Keys left out keep their value, null removes an override, and create follows update when only update is sent
export const applyRecordsPermissionsInput = ({
  stored,
  input,
}: {
  stored: RecordsPermissionsInput;
  input: RecordsPermissionsInput;
}) => {
  const canCreateAllRecords =
    input.canCreateAllRecords === undefined
      ? input.canUpdateAllRecords
      : input.canCreateAllRecords;

  return Object.fromEntries(
    RECORDS_PERMISSION_KEYS.map((key) => {
      const sent =
        key === 'canCreateAllRecords' ? canCreateAllRecords : input[key];

      return [key, (sent === undefined ? stored[key] : sent) ?? undefined];
    }),
  );
};
