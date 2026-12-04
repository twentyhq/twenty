// NULLs sort last and cannot be compared in a row value, hence the IS NULL key.
export const buildLabelIdentifierSortExpressions = ({
  objectNameSingular,
  labelIdentifierColumns,
}: {
  objectNameSingular: string;
  labelIdentifierColumns: string[];
}): string[] =>
  labelIdentifierColumns.flatMap((column) => [
    `"${objectNameSingular}"."${column}" IS NULL`,
    `COALESCE("${objectNameSingular}"."${column}"::text, '')`,
  ]);
