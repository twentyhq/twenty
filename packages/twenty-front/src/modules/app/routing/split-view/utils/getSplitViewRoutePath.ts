export const getSplitViewRoutePath = <TFirstPaneRoutePath extends string>(
  firstPaneRoutePath: TFirstPaneRoutePath,
) => `${firstPaneRoutePath}/split/*` as const;
