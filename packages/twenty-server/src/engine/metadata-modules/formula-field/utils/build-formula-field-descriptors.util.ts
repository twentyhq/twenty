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
> = {
  getSettings: (flatFieldMetadata: TFlatFieldMetadata) => object | null;
  findRelationTargetFlatFieldMetadatas: (
    flatFieldMetadata: TFlatFieldMetadata,
  ) => TFlatFieldMetadata[];
  findWorkspaceMemberFlatFieldMetadatas: () => TFlatFieldMetadata[] | undefined;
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
>({
  flatFieldMetadatas,
  getSettings,
  findRelationTargetFlatFieldMetadatas,
  findWorkspaceMemberFlatFieldMetadatas,
}: {
  flatFieldMetadatas: TFlatFieldMetadata[];
} & FormulaFieldDescriptorSourceReader<TFlatFieldMetadata>): ExpressionFieldDescriptor[] => {
  const isStored = (flatFieldMetadata: TFlatFieldMetadata) =>
    !isQueryTimeFormulaFieldMetadata(flatFieldMetadata);

  const fields = flatFieldMetadatas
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

      return {
        ...toScalarFieldDescriptor(flatFieldMetadata),
        relationType,
        relationTargetFields: findRelationTargetFlatFieldMetadatas(
          flatFieldMetadata,
        )
          .filter(isStored)
          .map(toScalarFieldDescriptor),
      };
    });

  const workspaceMemberFlatFieldMetadatas =
    findWorkspaceMemberFlatFieldMetadatas();

  if (!isDefined(workspaceMemberFlatFieldMetadatas)) {
    return fields;
  }

  return [
    ...fields,
    buildCurrentWorkspaceMemberExpressionField({
      workspaceMemberFields: workspaceMemberFlatFieldMetadatas
        .filter(isStored)
        .map(toScalarFieldDescriptor),
    }),
  ];
};
