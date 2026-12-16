export const maskRecordFields = <TRecord extends object>({
  record,
  maskedValueByFieldName,
}: {
  record: TRecord;
  maskedValueByFieldName: Record<string, unknown>;
}): TRecord => ({
  ...record,
  ...Object.fromEntries(
    Object.entries(maskedValueByFieldName).filter(
      ([fieldName]) => fieldName in record,
    ),
  ),
});
