import { fastDeepEqual, isDefined } from 'twenty-shared/utils';

import { validatePageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-page-layout-conditional-availability.util';

type ValidationInput = Parameters<
  typeof validatePageLayoutConditionalAvailability
>[0];
type RuleOnLayout = Pick<
  ValidationInput,
  'conditionalAvailability' | 'objectMetadataUniversalIdentifier'
>;

export const validateUpdatedPageLayoutConditionalAvailability = ({
  declared,
  effective,
  previousEffectiveRule,
  ...context
}: Pick<ValidationInput, 'flatEntityMaps' | 'metadataName'> & {
  declared: RuleOnLayout;
  effective: RuleOnLayout;
  previousEffectiveRule: RuleOnLayout['conditionalAvailability'];
}) => {
  const rules = isDefined(declared.conditionalAvailability) ? [declared] : [];

  if (
    !fastDeepEqual(previousEffectiveRule, effective.conditionalAvailability) &&
    !fastDeepEqual(declared, effective)
  ) {
    rules.push(effective);
  }

  return rules.flatMap((rule) =>
    validatePageLayoutConditionalAvailability({ ...context, ...rule }),
  );
};
