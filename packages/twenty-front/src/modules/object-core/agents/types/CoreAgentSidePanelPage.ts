import { type SidePanelPages } from 'twenty-shared/types';

export type CoreAgentSidePanelPage =
  | SidePanelPages.AgentCoreDataAccess
  | SidePanelPages.AgentCoreTest
  | SidePanelPages.ShareAgent;
