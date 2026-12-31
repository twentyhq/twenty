import {
  type FindOneApplicationQuery,
  TriggerType,
} from '~/generated-metadata/graphql';

export const applicationHasHttpTriggeredFunctions = (
  application?: Pick<
    NonNullable<FindOneApplicationQuery['findOneApplication']>,
    'logicFunctions'
  >,
): boolean =>
  (application?.logicFunctions ?? []).some(({ triggerTypes }) =>
    triggerTypes.includes(TriggerType.ROUTE),
  );
