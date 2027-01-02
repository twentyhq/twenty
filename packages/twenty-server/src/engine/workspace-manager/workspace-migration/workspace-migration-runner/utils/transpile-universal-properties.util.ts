import { isNull, isUndefined } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { capitalize } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { UNIVERSAL_PROPERTY_TRANSPILERS_BY_METADATA_NAME } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/constants/universal-property-transpilers-by-metadata-name.constant';

type UniversalPropertyTranspiler = (
  universalValue: unknown,
  allFlatEntityMaps: AllFlatEntityMaps,
) => unknown;

export const transpileUniversalProperties = ({
  metadataName,
  properties,
  allFlatEntityMaps,
}: {
  metadataName: AllMetadataName;
  properties: object;
  allFlatEntityMaps: AllFlatEntityMaps;
}): Record<string, unknown> => {
  const result: Record<string, unknown> = { ...properties };

  for (const [
    property,
    transpile,
  ] of Object.entries<UniversalPropertyTranspiler>(
    UNIVERSAL_PROPERTY_TRANSPILERS_BY_METADATA_NAME[metadataName] ?? {},
  )) {
    const universalProperty = `universal${capitalize(property)}`;
    const universalValue = result[universalProperty];

    if (isUndefined(universalValue)) {
      continue;
    }

    delete result[universalProperty];
    result[property] = isNull(universalValue)
      ? null
      : transpile(universalValue, allFlatEntityMaps);
  }

  return result;
};
