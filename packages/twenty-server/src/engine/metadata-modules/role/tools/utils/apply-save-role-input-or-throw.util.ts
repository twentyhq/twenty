import { msg } from '@lingui/core/macro';
import {
  type ApplicationPermissionGrant,
  type ObjectRecordsPermissionsManifest,
  type RoleManifest,
} from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import {
  type SaveRoleFieldInput,
  type SaveRoleInput,
} from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { buildRuleManifestFromRuleInput } from 'src/engine/metadata-modules/role/tools/utils/build-rule-manifest-from-rule-input.util';
import { createRoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

const RECORDS_PERMISSION_KEYS = [
  'canReadAllRecords',
  'canCreateAllRecords',
  'canUpdateAllRecords',
  'canSoftDeleteAllRecords',
  'canDestroyAllRecords',
] as const;

type RecordsPermissionsInput = Partial<
  Record<(typeof RECORDS_PERMISSION_KEYS)[number], boolean | null>
>;

type FieldAccessChange = SaveRoleFieldInput & {
  path: string;
  flatFieldMetadata: FlatFieldMetadata;
  objectUniversalIdentifier: string;
};

// Keys left out keep their value, null removes an override, and create follows update when only update is sent
const applyRecordsPermissions = ({
  stored,
  input,
}: {
  stored: RecordsPermissionsInput;
  input: RecordsPermissionsInput;
}) => {
  const canCreateAllRecords =
    input.canCreateAllRecords === undefined
      ? input.canUpdateAllRecords
      : input.canCreateAllRecords;

  return Object.fromEntries(
    RECORDS_PERMISSION_KEYS.map((key) => {
      const sent =
        key === 'canCreateAllRecords' ? canCreateAllRecords : input[key];

      return [key, (sent === undefined ? stored[key] : sent) ?? undefined];
    }),
  );
};

const withFieldAccess = ({
  objectRecordsPermissions: {
    unreadableFields = [],
    uneditableFields = [],
    ...objectRecordsPermissions
  },
  fieldUniversalIdentifier,
  access,
}: {
  objectRecordsPermissions: ObjectRecordsPermissionsManifest;
  fieldUniversalIdentifier: string;
  access: SaveRoleFieldInput['access'];
}): ObjectRecordsPermissionsManifest => {
  const isOtherField = (identifier: string) =>
    identifier !== fieldUniversalIdentifier;

  return {
    ...objectRecordsPermissions,
    unreadableFields: [
      ...unreadableFields.filter(isOtherField),
      ...(access === 'HIDDEN' ? [fieldUniversalIdentifier] : []),
    ],
    uneditableFields: [
      ...uneditableFields.filter(isOtherField),
      ...(access === 'FULL' ? [] : [fieldUniversalIdentifier]),
    ],
  };
};

export const applySaveRoleInputOrThrow = ({
  input,
  roleManifest,
  flatEntityMaps,
}: {
  input: SaveRoleInput;
  roleManifest: RoleManifest;
  flatEntityMaps: RoleToolFlatEntityMaps;
}): RoleManifest => {
  const { flatObjectMetadataMaps, flatFieldMetadataMaps } = flatEntityMaps;
  const flatWorkspaceMemberObjectMetadata =
    findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: flatObjectMetadataMaps,
      universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    });
  const problems: string[] = [];
  const reportProblem = (path: string, problem: string) => {
    problems.push(`${path}: ${problem}`);
  };
  const nameResolver = createRoleInputNameResolver({
    flatEntityMaps,
    reportProblem,
  });

  const reportRepeated = (path: string, names: string[]) => {
    [
      ...new Set(names.filter((name, index) => names.indexOf(name) !== index)),
    ].forEach((name) => reportProblem(path, `"${name}" is listed twice.`));
  };

  const {
    id: _id,
    label,
    description,
    icon,
    canReadAllRecords: _canReadAllRecords,
    canCreateAllRecords: _canCreateAllRecords,
    canUpdateAllRecords: _canUpdateAllRecords,
    canSoftDeleteAllRecords: _canSoftDeleteAllRecords,
    canDestroyAllRecords: _canDestroyAllRecords,
    objects = [],
    permissionFlags = [],
    applications = [],
    ...roleWideAccess
  } = input;

  const roleWideRecordsPermissions = applyRecordsPermissions({
    stored: roleManifest.recordsPermissions,
    input,
  });
  const objectByIdentifier = new Map(
    roleManifest.recordsPermissions.objects.map((objectRecordsPermissions) => [
      objectRecordsPermissions.objectUniversalIdentifier,
      objectRecordsPermissions,
    ]),
  );
  const getObject = (
    objectUniversalIdentifier: string,
  ): ObjectRecordsPermissionsManifest =>
    objectByIdentifier.get(objectUniversalIdentifier) ?? {
      objectUniversalIdentifier,
    };
  const fieldAccessChanges = new Map<string, FieldAccessChange>();
  const listedObjectNames: string[] = [];

  objects.forEach((object, objectIndex) => {
    const path = `objects[${objectIndex}]`;
    const flatObjectMetadata = nameResolver.findObject(
      `${path}.objectName`,
      object.objectName,
    );

    if (!isDefined(flatObjectMetadata)) {
      return;
    }

    const objectUniversalIdentifier = flatObjectMetadata.universalIdentifier;
    const stored = getObject(objectUniversalIdentifier);
    const { rowLevelRecordsPermissions = [], ...storedWithoutRules } = stored;

    listedObjectNames.push(flatObjectMetadata.nameSingular);
    objectByIdentifier.set(objectUniversalIdentifier, {
      ...storedWithoutRules,
      ...applyRecordsPermissions({ stored, input: object }),
      rowLevelRecordsPermissions: isDefined(object.rules)
        ? object.rules.map((rule, ruleIndex) =>
            buildRuleManifestFromRuleInput({
              path: `${path}.rules[${ruleIndex}]`,
              rule,
              storedRuleIds: rowLevelRecordsPermissions.map(
                ({ universalIdentifier }) => universalIdentifier,
              ),
              flatObjectMetadata,
              flatWorkspaceMemberObjectMetadata,
              flatObjectMetadataMaps,
              nameResolver,
              reportProblem,
            }),
          )
        : rowLevelRecordsPermissions,
    });

    object.fields?.forEach((field, fieldIndex) => {
      const fieldPath = `${path}.fields[${fieldIndex}]`;
      const flatFieldMetadata = nameResolver.findField(
        `${fieldPath}.fieldName`,
        field.fieldName,
        flatObjectMetadata,
      );

      if (isDefined(flatFieldMetadata)) {
        fieldAccessChanges.set(flatFieldMetadata.universalIdentifier, {
          ...field,
          path: fieldPath,
          flatFieldMetadata,
          objectUniversalIdentifier,
        });
      }
    });
    reportRepeated(
      `${path}.fields`,
      (object.fields ?? []).map(({ fieldName }) => fieldName),
    );
  });
  reportRepeated('objects', listedObjectNames);

  // Both sides of a relation show the same link, so they get the same access
  for (const change of [...fieldAccessChanges.values()]) {
    const { flatFieldMetadata, access, path } = change;
    const inverseField =
      flatFieldMetadata.type === FieldMetadataType.RELATION &&
      isDefined(
        flatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier,
      )
        ? flatFieldMetadataMaps.byUniversalIdentifier[
            flatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier
          ]
        : undefined;

    if (!isDefined(inverseField)) {
      continue;
    }

    const inverseChange = fieldAccessChanges.get(
      inverseField.universalIdentifier,
    );

    if (isDefined(inverseChange) && inverseChange.access !== access) {
      reportProblem(
        path,
        `"${change.fieldName}" and ${inverseChange.path} "${inverseChange.fieldName}" are two sides of one relation, so give them the same access.`,
      );
    }

    fieldAccessChanges.set(inverseField.universalIdentifier, {
      ...change,
      flatFieldMetadata: inverseField,
      objectUniversalIdentifier: inverseField.objectMetadataUniversalIdentifier,
    });
  }

  for (const [
    fieldUniversalIdentifier,
    { objectUniversalIdentifier, access },
  ] of fieldAccessChanges) {
    objectByIdentifier.set(
      objectUniversalIdentifier,
      withFieldAccess({
        objectRecordsPermissions: getObject(objectUniversalIdentifier),
        fieldUniversalIdentifier,
        access,
      }),
    );
  }

  const permissionFlagIdentifiers = new Set(
    roleManifest.permissionFlagUniversalIdentifiers,
  );

  permissionFlags.forEach(({ key, isGranted }, index) => {
    const permissionFlag = nameResolver.findPermissionFlag(
      `permissionFlags[${index}].key`,
      key,
    );

    if (!isDefined(permissionFlag)) {
      return;
    }

    if (isGranted) {
      permissionFlagIdentifiers.add(permissionFlag.universalIdentifier);
    } else {
      permissionFlagIdentifiers.delete(permissionFlag.universalIdentifier);
    }
  });
  reportRepeated(
    'permissionFlags',
    permissionFlags.map(({ key }) => key),
  );

  const applicationByIdentifier = new Map<string, ApplicationPermissionGrant>(
    (roleManifest.applicationPermissions ?? []).map((applicationPermission) => [
      applicationPermission.applicationUniversalIdentifier,
      applicationPermission,
    ]),
  );

  applications.forEach((application, index) => {
    const applicationUniversalIdentifier = nameResolver.findApplication(
      `applications[${index}].applicationName`,
      application.applicationName,
    )?.universalIdentifier;

    if (!isDefined(applicationUniversalIdentifier)) {
      return;
    }

    if (application.canAccessApplication === null) {
      applicationByIdentifier.delete(applicationUniversalIdentifier);

      return;
    }

    const stored = applicationByIdentifier.get(applicationUniversalIdentifier);
    const canAccessApplication =
      application.canAccessApplication ??
      stored?.canAccessApplication ??
      input.canAccessAllApplications ??
      roleManifest.canAccessAllApplications ??
      false;

    applicationByIdentifier.set(applicationUniversalIdentifier, {
      applicationUniversalIdentifier,
      canAccessApplication,
      canAccessAllPermissionFlags:
        application.canAccessAllPermissionFlags ??
        (stored?.canAccessApplication === canAccessApplication
          ? stored.canAccessAllPermissionFlags
          : canAccessApplication),
    });
  });
  reportRepeated(
    'applications',
    applications.map(({ applicationName }) => applicationName),
  );

  if (isNonEmptyArray(problems)) {
    throw new PermissionsException(
      `Nothing was changed. Fix ${problems.length === 1 ? 'this' : `these ${problems.length} problems`} and call save_role again:\n${problems.map((problem) => `- ${problem}`).join('\n')}`,
      PermissionsExceptionCode.INVALID_ARG,
      {
        userFriendlyMessage: msg`The role was not saved because some of the requested changes are not valid.`,
      },
    );
  }

  return {
    ...roleManifest,
    ...roleWideAccess,
    label: label ?? roleManifest.label,
    description:
      description === undefined
        ? roleManifest.description
        : (description ?? undefined),
    icon: icon === undefined ? roleManifest.icon : (icon ?? undefined),
    recordsPermissions: {
      ...roleWideRecordsPermissions,
      objects: [...objectByIdentifier.values()],
    },
    permissionFlagUniversalIdentifiers: [...permissionFlagIdentifiers],
    applicationPermissions: [...applicationByIdentifier.values()],
  };
};
