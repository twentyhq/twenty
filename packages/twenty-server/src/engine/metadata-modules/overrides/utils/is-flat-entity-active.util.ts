import { isBoolean } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { readAuthoredOverrideProperty } from 'src/engine/metadata-modules/overrides/utils/read-authored-override-property.util';

export const isFlatEntityActive = ({
  metadataName,
  flatEntity,
}: {
  metadataName: AllMetadataName;
  flatEntity: {
    isActive: boolean;
    applicationUniversalIdentifier?: string;
    overrides?: unknown;
    universalOverrides?: unknown;
  };
}): boolean => {
  const overriddenIsActive = readAuthoredOverrideProperty({
    metadataName,
    overrides: flatEntity.overrides ?? flatEntity.universalOverrides,
    path: ['isActive'],
    authorContext: {
      ownerApplicationUniversalIdentifier:
        flatEntity.applicationUniversalIdentifier,
    },
  });

  return isBoolean(overriddenIsActive)
    ? overriddenIsActive
    : flatEntity.isActive;
};
