import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';
import { isDefined } from '@/utils/validation/isDefined';

export const getRolePermissionFlagUniversalIdentifier = ({
  applicationUniversalIdentifier,
  roleUniversalIdentifier,
  permissionFlagUniversalIdentifier,
  itemUniversalIdentifier,
}: {
  applicationUniversalIdentifier: string;
  roleUniversalIdentifier: string;
  permissionFlagUniversalIdentifier: string;
  itemUniversalIdentifier?: string;
}): string =>
  computeDeterministicUuid({
    entityNamespace: 'rolePermissionFlag',
    value: [
      roleUniversalIdentifier,
      permissionFlagUniversalIdentifier,
      itemUniversalIdentifier,
    ]
      .filter(isDefined)
      .join(':'),
    applicationUniversalIdentifier,
  });
