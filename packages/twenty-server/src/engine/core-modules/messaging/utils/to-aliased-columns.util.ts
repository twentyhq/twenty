export const toAliasedColumns = ({
  alias,
  columnsSelect,
}: {
  alias: string;
  columnsSelect: Record<string, true>;
}): string[] =>
  Object.keys(columnsSelect).map((columnName) => `${alias}.${columnName}`);
