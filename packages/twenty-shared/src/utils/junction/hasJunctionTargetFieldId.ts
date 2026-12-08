import { isDefined } from '@/utils/validation/isDefined';

export const hasJunctionTargetFieldId = (
  settings: unknown,
): settings is { junctionTargetFieldId: string } => {
  if (!isDefined(settings) || typeof settings !== 'object') {
    return false;
  }
  return (
    'junctionTargetFieldId' in settings &&
    typeof settings.junctionTargetFieldId === 'string' &&
    settings.junctionTargetFieldId.length > 0
  );
};
