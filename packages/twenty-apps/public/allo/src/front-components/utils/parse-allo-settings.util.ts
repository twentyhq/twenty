import {
  ALLO_APPLICATION_VARIABLE_KEYS,
  ALLO_CONTACT_CREATION_POLICY,
} from 'src/constants/allo-application-variables.constant';
import { type AlloSettings } from 'src/types/allo-settings.type';

export const parseAlloSettings = (
  applicationVariables: { key: string; value: string }[],
): AlloSettings => {
  const valueByKey = new Map(
    applicationVariables.map(({ key, value }) => [key, value]),
  );
  const storedPolicy = valueByKey.get(
    ALLO_APPLICATION_VARIABLE_KEYS.contactCreationPolicy,
  );

  return {
    contactCreationPolicy:
      Object.values(ALLO_CONTACT_CREATION_POLICY).find(
        (policy) => policy === storedPolicy,
      ) ?? ALLO_CONTACT_CREATION_POLICY.outbound,
    isNameMatchingEnabled:
      valueByKey.get(ALLO_APPLICATION_VARIABLE_KEYS.nameMatchingEnabled) !==
      'false',
  };
};
