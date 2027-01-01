import { isNonEmptyArray, isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { findSimilarNames } from 'src/engine/core-modules/tool-provider/utils/find-similar-names.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';
import { type RoleToolFlatEntityMaps } from 'src/engine/metadata-modules/role/tools/types/role-tool-flat-entity-maps.type';

export type RoleInputNameResolver = {
  findObject: (reference: {
    path: string;
    objectName: string;
  }) => FlatObjectMetadata | undefined;
  findField: (reference: {
    path: string;
    fieldName: string;
    flatObjectMetadata: FlatObjectMetadata;
  }) => FlatFieldMetadata | undefined;
  findPermissionFlag: (reference: {
    path: string;
    key: string;
  }) => FlatPermissionFlag | undefined;
  findApplication: (reference: {
    path: string;
    name: string;
  }) => FlatApplication | undefined;
};

const describeSimilarNames = ({
  name,
  candidateNames,
  listHint,
}: {
  name: string;
  candidateNames: string[];
  listHint: string;
}) => {
  const similarNames = findSimilarNames({ name, candidateNames });

  return isNonEmptyArray(similarNames)
    ? `Did you mean ${similarNames.map((similarName) => `"${similarName}"`).join(' or ')}?`
    : listHint;
};

export const createRoleInputNameResolver = ({
  flatEntityMaps: {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatPermissionFlagMaps,
    flatApplicationMaps,
  },
  problems,
}: {
  flatEntityMaps: RoleToolFlatEntityMaps;
  problems: Pick<RoleInputProblems, 'report'>;
}): RoleInputNameResolver => ({
  findObject: ({ path, objectName }) => {
    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId:
        getObjectMetadataIdByName({ flatObjectMetadataMaps, objectName }) ?? '',
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      problems.report({
        path,
        problem: `no object is named "${objectName}". ${describeSimilarNames({
          name: objectName,
          candidateNames: Object.values(
            flatObjectMetadataMaps.byUniversalIdentifier,
          )
            .filter(isDefined)
            .map(({ nameSingular }) => nameSingular),
          listHint: 'list_objects lists the objects.',
        })}`,
      });
    }

    return flatObjectMetadata;
  },
  findField: ({ path, fieldName, flatObjectMetadata }) => {
    const flatFieldMetadatas = getFlatFieldsFromFlatObjectMetadata(
      flatObjectMetadata,
      flatFieldMetadataMaps,
    );
    const flatFieldMetadata = flatFieldMetadatas.find(
      ({ name }) => name === fieldName,
    );

    if (!isDefined(flatFieldMetadata)) {
      problems.report({
        path,
        problem: `${flatObjectMetadata.nameSingular} has no field named "${fieldName}". ${describeSimilarNames(
          {
            name: fieldName,
            candidateNames: flatFieldMetadatas.map(({ name }) => name),
            listHint: `list_fields lists the fields of ${flatObjectMetadata.nameSingular}.`,
          },
        )}`,
      });
    }

    return flatFieldMetadata;
  },
  findPermissionFlag: ({ path, key }) => {
    const flatPermissionFlags = Object.values(
      flatPermissionFlagMaps.byUniversalIdentifier,
    ).filter(isDefined);
    const flatPermissionFlag = flatPermissionFlags.find(
      (candidate) => candidate.key === key,
    );

    if (!isDefined(flatPermissionFlag)) {
      problems.report({
        path,
        problem: `no permission flag has the key "${key}". Keys: ${flatPermissionFlags
          .map((candidate) => candidate.key)
          .sort()
          .join(', ')}.`,
      });
    }

    return flatPermissionFlag;
  },
  findApplication: ({ path, name }) => {
    const flatApplications = Object.values(flatApplicationMaps.byId).filter(
      isDefined,
    );
    const matchingFlatApplications = flatApplications.filter(
      (candidate) =>
        candidate.name === name || candidate.universalIdentifier === name,
    );

    if (matchingFlatApplications.length === 1) {
      return matchingFlatApplications[0];
    }

    problems.report({
      path,
      problem: isNonEmptyArray(matchingFlatApplications)
        ? `several apps are named "${name}". Use one of their universal identifiers: ${matchingFlatApplications
            .map(({ universalIdentifier }) => universalIdentifier)
            .join(', ')}.`
        : `no installed app is named "${name}". Installed apps: ${flatApplications
            .map((candidate) => `"${candidate.name}"`)
            .sort()
            .join(', ')}.`,
    });

    return undefined;
  },
});
