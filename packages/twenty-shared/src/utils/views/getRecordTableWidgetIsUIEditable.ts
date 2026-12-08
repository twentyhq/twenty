import {
  PageLayoutType,
  type PageLayoutWidgetConfiguration,
  type RecordTableConfiguration,
} from '@/types';

export const getRecordTableWidgetIsUIEditable = ({
  configuration,
  pageLayoutType,
}: {
  configuration:
    | {
        configurationType: PageLayoutWidgetConfiguration['configurationType'];
        isUIEditable?: RecordTableConfiguration['isUIEditable'] | null;
      }
    | undefined;
  pageLayoutType: PageLayoutType;
}): boolean =>
  configuration?.configurationType === 'RECORD_TABLE' &&
  (configuration.isUIEditable ?? pageLayoutType === PageLayoutType.RECORD_PAGE);
