import { PageLayoutType } from '@/types';

export const getRecordTableWidgetIsUIEditable = (
  configuration:
    | { configurationType: string; isUIEditable?: boolean | null }
    | undefined,
  pageLayoutType: PageLayoutType,
): boolean =>
  configuration?.configurationType === 'RECORD_TABLE' &&
  (configuration.isUIEditable ?? pageLayoutType === PageLayoutType.RECORD_PAGE);
