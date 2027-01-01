import {
  AIRCALL_CONTACT_CREATION_POLICY,
  AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY,
} from 'src/constants/aircall-contact-creation-policy.constant';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { resolveAircallContactCreationPolicy } from 'src/utils/resolve-aircall-contact-creation-policy.util';

export const isPersonCreationAllowed = (
  direction: AircallCall['direction'],
): boolean => {
  const policy = resolveAircallContactCreationPolicy(
    process.env[AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY],
  );

  return (
    policy === AIRCALL_CONTACT_CREATION_POLICY.outboundAndInbound ||
    policy === direction
  );
};
