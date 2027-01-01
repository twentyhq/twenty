import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';

// A role application is identified by its authorized application, within its role.
export const getRoleApplicationUniversalIdentifier = ({
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  authorizedApplicationUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  authorizedApplicationUniversalIdentifier: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'roleApplication',
    value: `${roleUniversalIdentifier}:${authorizedApplicationUniversalIdentifier}`,
    applicationUniversalIdentifier,
  });
