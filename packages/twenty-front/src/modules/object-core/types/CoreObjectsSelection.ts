import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export type CoreObjectsSelection = {
  filterSettings: FilterSettings;
  rowIds: string[];
};
