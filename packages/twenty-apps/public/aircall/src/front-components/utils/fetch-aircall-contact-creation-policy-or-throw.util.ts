import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY } from 'src/constants/aircall-contact-creation-policy.constant';
import { APPLICATION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';
import { resolveAircallContactCreationPolicy } from 'src/utils/resolve-aircall-contact-creation-policy.util';

export const fetchAircallContactCreationPolicyOrThrow =
  async (): Promise<AircallContactCreationPolicy> => {
    const { findOneApplication } = await new MetadataApiClient().query({
      findOneApplication: {
        __args: { universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER },
        applicationVariables: { key: true, value: true },
      },
    });

    return resolveAircallContactCreationPolicy(
      findOneApplication.applicationVariables.find(
        ({ key }) => key === AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY,
      )?.value,
    );
  };
