export const replaceStoredViewChildren = <
  TViewChild extends { viewId: string },
>({
  storedViewChildren,
  viewIdsKeepingChildren,
  addedViewChildren = [],
}: {
  storedViewChildren: TViewChild[];
  viewIdsKeepingChildren: Set<string>;
  addedViewChildren?: TViewChild[];
}): TViewChild[] => [
  ...storedViewChildren.filter((viewChild) =>
    viewIdsKeepingChildren.has(viewChild.viewId),
  ),
  ...addedViewChildren,
];
