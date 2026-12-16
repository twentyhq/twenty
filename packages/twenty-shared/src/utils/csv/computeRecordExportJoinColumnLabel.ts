import { doNotTranslate } from '@/i18n/do-not-translate';
import { computeRecordExportRelationLabel } from '@/utils/csv/computeRecordExportRelationLabel';

export const computeRecordExportJoinColumnLabel = (
  relationLabel: Parameters<typeof computeRecordExportRelationLabel>[0],
): string =>
  `${computeRecordExportRelationLabel(relationLabel)} ${doNotTranslate('Id')}`;
