import { type SkillManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  exportFlatEntities,
  type ManifestConversion,
} from 'src/engine/core-modules/application/application-manifest/utils/export-flat-entities.util';
import { fromFlatSkillToSkillManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-skill-to-skill-manifest.util';
import { fromSkillManifestToUniversalFlatSkill } from 'src/engine/core-modules/application/application-manifest/converters/from-skill-manifest-to-universal-flat-skill.util';
import { getUnreproducedPropertiesReason } from 'src/engine/core-modules/application/application-manifest/utils/get-unreproduced-properties-reason.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';

const convertFlatSkill = (
  flatSkill: FlatSkill,
): ManifestConversion<SkillManifest> => {
  const manifest = fromFlatSkillToSkillManifest({ flatSkill });
  const reason = getUnreproducedPropertiesReason({
    metadataName: 'skill',
    flatEntity: flatSkill,
    reproducedUniversalFlatEntity: fromSkillManifestToUniversalFlatSkill({
      skillManifest: manifest,
      applicationUniversalIdentifier: flatSkill.applicationUniversalIdentifier,
      now: flatSkill.updatedAt,
    }),
  });

  return isDefined(reason) ? { reason } : { manifest };
};

export const reconstructSkillsManifest = ({
  applicationAllFlatEntityMaps,
}: {
  applicationAllFlatEntityMaps: Pick<AllFlatEntityMaps, 'flatSkillMaps'>;
}) => {
  const { manifests: skills, coverage } = exportFlatEntities({
    metadataName: 'skill',
    flatEntityMaps: applicationAllFlatEntityMaps.flatSkillMaps,
    convert: convertFlatSkill,
  });

  return { skills, coverage };
};
