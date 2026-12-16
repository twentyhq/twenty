import { FieldMetadataType } from '@/types/FieldMetadataType';
import { type RelationType } from '@/types/RelationType';
import { computeRecordExportRelationLabel } from '@/utils/csv/computeRecordExportRelationLabel';

export const expandRecordExportMorphFields = ({
  label,
  morphTargets,
}: {
  label: string;
  morphTargets: {
    fieldName: string;
    labelSingular: string;
    relationType: RelationType;
  }[];
}) =>
  morphTargets.map((target) => ({
    name: target.fieldName,
    label: computeRecordExportRelationLabel({
      relationFieldLabel: label,
      morphTargetLabelSingular: target.labelSingular,
    }),
    type: FieldMetadataType.MORPH_RELATION,
    relationType: target.relationType,
  }));
