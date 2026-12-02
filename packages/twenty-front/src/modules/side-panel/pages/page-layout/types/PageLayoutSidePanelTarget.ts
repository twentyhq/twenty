import { type TargetRecordIdentifier } from '@/ui/layout/contexts/TargetRecordIdentifier';

export type PageLayoutSidePanelTarget = {
  pageLayoutId: string;
  tabListInstanceId?: string;
  targetRecordIdentifier: TargetRecordIdentifier;
};
