type RecordActions = {
  canRead: boolean;
  canUpdate: boolean;
  canSoftDelete: boolean;
  canDelete: boolean;
};

export const buildRecordAccessSummary = ({
  records,
  isPropagationInProgress,
}: {
  records: RecordActions[];
  isPropagationInProgress: boolean;
}): string => {
  if (isPropagationInProgress) {
    return 'Access is still being recomputed. Recheck after propagation finishes before diagnosing restrictions.';
  }

  const count = (action: keyof RecordActions) =>
    records.filter((record) => record[action]).length;
  const readable = count('canRead');
  const updatable = count('canUpdate');
  const softDeletable = count('canSoftDelete');
  const deletable = count('canDelete');
  const summary = `Of ${records.length} checked, this member can read ${readable}, update ${updatable}, soft-delete ${softDeletable} and permanently delete ${deletable}. Check field restrictions separately.`;

  const grants = [readable, updatable, softDeletable, deletable];

  if (grants.some((total) => total > 0 && total < records.length)) {
    return `${summary} Access varies by record. Check row rules and sharing before suggesting a role change.`;
  }

  if (grants.includes(0)) {
    return `${summary} For a blocked action, verify the relevant permissions with list_roles by roleId before attributing the cause or suggesting a scoped grant.`;
  }

  return summary;
};
