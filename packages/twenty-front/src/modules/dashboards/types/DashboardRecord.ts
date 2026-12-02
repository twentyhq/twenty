import { type ObjectRecord } from '@/object-record/types/ObjectRecord';

export type DashboardRecord = ObjectRecord & {
  pageLayoutId?: string | null;
};
