import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  type FieldMetadataFormula,
  type FieldMetadataType,
  RelationType,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import {
  buildCurrentWorkspaceMemberExpressionField,
  getFieldMetadataFormulaEvaluation,
  isDefined,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';

type FormulaFieldDescriptorSource = {
  name: string;
  type: FieldMetadataType;
  universalIdentifier: string;
  formula: Partial<
    Pick<FieldMetadataFormula, 'expression' | 'evaluation'>
  > | null;
};

type FormulaFieldDescriptorSourceReader<
  TFlatFieldMetadata extends FormulaFieldDescriptorSource,
  TFlatObjectMetadata extends { universalIdentifier: string },
> = {
  flatObjectMetadataMaps: {
    byUniversalIdentifier: Partial<Record<string, TFlatObjectMetadata>>;
  };
  getSettings: (flatFieldMetadata: TFlatFieldMetadata) => object | null;
  findFlatFieldMetadatas: (
    flatObjectMetadata: TFlatObjectMetadata,
  ) => TFlatFieldMetadata[];
  findRelationTargetFlatObjectMetadata: (
    flatFieldMetadata: TFlatFieldMetadata,
  ) => TFlatObjectMetadata | undefined;
};

const toScalarFieldDescriptor = ({
  name,
  type,
  universalIdentifier,
  formula,
}: FormulaFieldDescriptorSource): ExpressionFieldDescriptor => {
  const formulaEvaluation = getFieldMetadataFormulaEvaluation({ formula });

  return {
    name,
    type,
    universalIdentifier,
    ...(isDefined(formulaEvaluation) ? { formulaEvaluation } : {}),
  };
};

// A formula reads stored values only, so query-time formulas are left out on both sides of a relation
export const buildFormulaFieldDescriptors = <
  TFlatFieldMetadata extends FormulaFieldDescriptorSource,
  TFlatObjectMetadata extends { universalIdentifier: string },
>({
  flatObjectMetadata,
  flatObjectMetadataMaps,
  getSettings,
  findFlatFieldMetadatas,
  findRelationTargetFlatObjectMetadata,
}: {
  flatObjectMetadata: TFlatObjectMetadata;
} & FormulaFieldDescriptorSourceReader<
  TFlatFieldMetadata,
  TFlatObjectMetadata
>): ExpressionFieldDescriptor[] => {
  const isStored = (flatFieldMetadata: TFlatFieldMetadata) =>
    !isQueryTimeFormulaFieldMetadata(flatFieldMetadata);
  const buildRelationTargetFields = (
    relationTargetFlatObjectMetadata: TFlatObjectMetadata,
  ) =>
    findFlatFieldMetadatas(relationTargetFlatObjectMetadata)
      .filter(isStored)
      .map(toScalarFieldDescriptor);

  const fields = findFlatFieldMetadatas(flatObjectMetadata)
    .filter(isStored)
    .map((flatFieldMetadata) => {
      const settings = getSettings(flatFieldMetadata);
      const relationType =
        isDefined(settings) && 'relationType' in settings
          ? settings.relationType
          : undefined;

      if (
        relationType !== RelationType.MANY_TO_ONE &&
        relationType !== RelationType.ONE_TO_MANY
      ) {
        return toScalarFieldDescriptor(flatFieldMetadata);
      }

      const relationTargetFlatObjectMetadata =
        findRelationTargetFlatObjectMetadata(flatFieldMetadata);

      return {
        ...toScalarFieldDescriptor(flatFieldMetadata),
        relationType,
        relationTargetFields: isDefined(relationTargetFlatObjectMetadata)
          ? buildRelationTargetFields(relationTargetFlatObjectMetadata)
          : [],
      };
    });

  const workspaceMemberFlatObjectMetadata =
    flatObjectMetadataMaps.byUniversalIdentifier[
      STANDARD_OBJECTS.workspaceMember.universalIdentifier
    ];

  if (
    !isDefined(workspaceMemberFlatObjectMetadata) ||
    workspaceMemberFlatObjectMetadata.universalIdentifier ===
      flatObjectMetadata.universalIdentifier
  ) {
    return fields;
  }

  return [
    ...fields,
    buildCurrentWorkspaceMemberExpressionField({
      workspaceMemberFields: buildRelationTargetFields(
        workspaceMemberFlatObjectMetadata,
      ),
    }),
  ];
};
