import { PageLayoutType, type PageLayoutWidgetConfiguration } from '@/types';

export const getRecordTableWidgetIsUIEditable = ({
  configuration,
  pageLayoutType,
}: {
  configuration:
    | {
        configurationType: PageLayoutWidgetConfiguration['configurationType'];
        isUIEditable?: boolean | null;
      }
    | undefined;
  pageLayoutType: PageLayoutType;
}): boolean =>
  configuration?.configurationType === 'RECORD_TABLE' &&
  (configuration.isUIEditable ?? pageLayoutType === PageLayoutType.RECORD_PAGE);
