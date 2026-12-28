import { type FieldRestriction } from 'src/engine/core-modules/application/application-manifest/utils/build-object-records-permissions-manifests.util';
import { type UniversalFlatFieldPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-permission.type';

export const fromFlatFieldPermissionToFieldRestriction = ({
  flatFieldPermission,
}: {
  flatFieldPermission: UniversalFlatFieldPermission;
}): FieldRestriction => ({
  universalIdentifier: flatFieldPermission.universalIdentifier,
  applicationUniversalIdentifier:
    flatFieldPermission.applicationUniversalIdentifier,
  roleUniversalIdentifier: flatFieldPermission.roleUniversalIdentifier,
  objectUniversalIdentifier:
    flatFieldPermission.objectMetadataUniversalIdentifier,
  fieldUniversalIdentifier:
    flatFieldPermission.fieldMetadataUniversalIdentifier,
  rowLevelPermissionRuleUniversalIdentifier:
    flatFieldPermission.rowLevelPermissionRuleUniversalIdentifier,
  canReadFieldValue: flatFieldPermission.canReadFieldValue ?? null,
  canUpdateFieldValue: flatFieldPermission.canUpdateFieldValue ?? null,
});
