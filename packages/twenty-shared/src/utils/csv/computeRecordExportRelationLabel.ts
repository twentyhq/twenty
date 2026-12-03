import { isDefined } from '@/utils/validation/isDefined';

export const computeRecordExportRelationLabel = ({
  relationFieldLabel,
  morphTargetLabelSingular,
}: {
  relationFieldLabel: string;
  morphTargetLabelSingular?: string;
}): string =>
  isDefined(morphTargetLabelSingular)
    ? `${relationFieldLabel} / ${morphTargetLabelSingular}`
    : relationFieldLabel;
