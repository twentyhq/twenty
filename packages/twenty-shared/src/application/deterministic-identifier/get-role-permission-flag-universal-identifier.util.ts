import { computeDeterministicUuid } from '@/application/deterministic-identifier/compute-deterministic-uuid.util';
import { isDefined } from '@/utils/validation/isDefined';

// A role permission flag is identified by its permission flag, and the item it is limited to, within its role.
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
