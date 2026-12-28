import { type MetadataSchema } from 'twenty-client-sdk/metadata';

import { type AppPlanAction } from '@/app/deployment/types/app-plan.type';
import { type InstalledApplicationChange } from '@/app/deployment/types/installed-application-change.type';

export type ApplyJobStatus = {
  state: MetadataSchema.JobState;
  step: MetadataSchema.ApplicationApplyStep | undefined;
  percentage: number | undefined;
  currentApplicationChange: InstalledApplicationChange | undefined;
  appliedApplicationChanges: InstalledApplicationChange[];
  isSynced: boolean;
  appliedActions: AppPlanAction[] | undefined;
  unapprovedUninstalls: InstalledApplicationChange[];
  unapprovedActions: AppPlanAction[];
};
