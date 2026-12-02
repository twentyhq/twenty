export type SplitViewPaneRecordPage = { pathname: string } & (
  | { type: 'list'; objectNamePlural: string }
  | { type: 'record'; objectNameSingular: string; objectRecordId: string }
);
