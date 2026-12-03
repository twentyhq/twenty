export const replaceOneToManyChildren = <TChild extends object>({
  children,
  foreignKey,
  parentIds,
  replacingChildren,
}: {
  children: TChild[];
  foreignKey: string;
  parentIds: string[];
  replacingChildren: TChild[];
}): TChild[] => {
  const replacedParentIds = new Set(parentIds);

  return [
    ...children.filter(
      (child) =>
        !replacedParentIds.has(
          (child as Record<string, unknown>)[foreignKey] as string,
        ),
    ),
    ...replacingChildren,
  ];
};
