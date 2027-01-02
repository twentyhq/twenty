import { AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY } from 'src/constants/aircall-contact-creation-policy.constant';
import { AIRCALL_NAME_MATCHING_ENABLED_VARIABLE_KEY } from 'src/constants/aircall-name-matching.constant';
import { type AircallSettings } from 'src/types/aircall-settings.type';
import { resolveAircallContactCreationPolicy } from 'src/utils/resolve-aircall-contact-creation-policy.util';

export const resolveAircallSettings = (
  valueByKey: Record<string, string | undefined>,
): AircallSettings => ({
  contactCreationPolicy: resolveAircallContactCreationPolicy(
    valueByKey[AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY],
  ),
  isNameMatchingEnabled:
    valueByKey[AIRCALL_NAME_MATCHING_ENABLED_VARIABLE_KEY] !== 'false',
});
