import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import {
  type SaveRoleFieldInput,
  type SaveRoleObjectInput,
} from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';
import { applyRecordsPermissionsInput } from 'src/engine/metadata-modules/role/tools/utils/apply-records-permissions-input.util';
import { buildRuleManifestFromRuleInput } from 'src/engine/metadata-modules/role/tools/utils/build-rule-manifest-from-rule-input.util';
import { type RoleInputNameResolver } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-name-resolver.util';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';
import {
  type FieldAccessChange,
  mirrorFieldAccessChangesOnRelations,
} from 'src/engine/metadata-modules/role/tools/utils/mirror-field-access-changes-on-relations.util';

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

export const applyObjectInputs = ({
  objectInputs,
  storedObjects,
  flatEntityMaps: { flatObjectMetadataMaps, flatFieldMetadataMaps },
  nameResolver,
  problems,
}: {
  objectInputs: SaveRoleObjectInput[];
  storedObjects: ObjectRecordsPermissionsManifest[];
  flatEntityMaps: Pick<
    RoleToolFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >;
  nameResolver: Pick<RoleInputNameResolver, 'findObject' | 'findField'>;
  problems: RoleInputProblems;
}): ObjectRecordsPermissionsManifest[] => {
  const flatWorkspaceMemberObjectMetadata =
    findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: flatObjectMetadataMaps,
      universalIdentifier: STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    });
  const objectByIdentifier = new Map(
    storedObjects.map((objectRecordsPermissions) => [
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
  const fieldAccessChanges: FieldAccessChange[] = [];
  const listedObjectNames: string[] = [];

  objectInputs.forEach((object, objectIndex) => {
    const path = `objects[${objectIndex}]`;
    const flatObjectMetadata = nameResolver.findObject({
      path: `${path}.objectName`,
      objectName: object.objectName,
    });

    if (!isDefined(flatObjectMetadata)) {
      return;
    }

    const objectUniversalIdentifier = flatObjectMetadata.universalIdentifier;
    const stored = getObject(objectUniversalIdentifier);
    const { rowLevelRecordsPermissions = [], ...storedWithoutRules } = stored;

    listedObjectNames.push(flatObjectMetadata.nameSingular);
    objectByIdentifier.set(objectUniversalIdentifier, {
      ...storedWithoutRules,
      ...applyRecordsPermissionsInput({ stored, input: object }),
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
              problems,
            }),
          )
        : rowLevelRecordsPermissions,
    });

    object.fields?.forEach((field, fieldIndex) => {
      const fieldPath = `${path}.fields[${fieldIndex}]`;
      const flatFieldMetadata = nameResolver.findField({
        path: `${fieldPath}.fieldName`,
        fieldName: field.fieldName,
        flatObjectMetadata,
      });

      if (isDefined(flatFieldMetadata)) {
        fieldAccessChanges.push({
          ...field,
          path: fieldPath,
          flatFieldMetadata,
          objectUniversalIdentifier,
        });
      }
    });
    problems.reportRepeated({
      path: `${path}.rules`,
      names: (object.rules ?? []).flatMap(({ id }) => id ?? []),
    });
    problems.reportRepeated({
      path: `${path}.fields`,
      names: (object.fields ?? []).map(({ fieldName }) => fieldName),
    });
  });
  problems.reportRepeated({ path: 'objects', names: listedObjectNames });

  for (const {
    flatFieldMetadata: { universalIdentifier: fieldUniversalIdentifier },
    objectUniversalIdentifier,
    access,
  } of mirrorFieldAccessChangesOnRelations({
    fieldAccessChanges,
    flatFieldMetadataMaps,
    problems,
  })) {
    objectByIdentifier.set(
      objectUniversalIdentifier,
      withFieldAccess({
        objectRecordsPermissions: getObject(objectUniversalIdentifier),
        fieldUniversalIdentifier,
        access,
      }),
    );
  }

  return [...objectByIdentifier.values()];
};
