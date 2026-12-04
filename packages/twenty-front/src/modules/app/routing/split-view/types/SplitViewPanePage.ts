export type SplitViewPanePage = { pathname: string } & (
  | { type: 'list'; objectNamePlural: string }
  | { type: 'record'; objectNameSingular: string; objectRecordId: string }
);
