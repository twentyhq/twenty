import { type SidePanelPages } from 'twenty-shared/types';

export type CoreObjectFiltersSidePanelPage =
  | SidePanelPages.WorkflowCoreFilters
  | SidePanelPages.AgentCoreFilters
  | SidePanelPages.LogicFunctionCoreFilters
  | SidePanelPages.WebhookCoreFilters;
