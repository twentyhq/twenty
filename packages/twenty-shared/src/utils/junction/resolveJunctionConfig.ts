import { isDefined } from '@/utils/validation/isDefined';
import { type JunctionConfig, type JunctionObject } from './JunctionMetadata';
import { getJunctionConfig } from './getJunctionConfig';
import { resolveReverseJunctionConfig } from './resolveReverseJunctionConfig';
import { hasJunctionTargetFieldId } from './hasJunctionTargetFieldId';

type JunctionDirection = 'forward' | 'reverse';

const toValidResolvedJunctionConfig = <TObject extends JunctionObject>({
  config: {
    junctionObjectMetadata,
    sourceField,
    targetFields,
    isMorphRelation,
  },
  direction,
}: {
  config: Extract<JunctionConfig<TObject>, { isValid: true }>;
  direction: JunctionDirection;
}) => ({
  junctionObjectMetadata,
  sourceField,
  targetFields,
  isMorphRelation,
  direction,
  isValid: true as const,
});

const getInvalidResolvedJunctionConfig = <TObject extends JunctionObject>({
  junctionObjectMetadataId,
  direction,
  findObject,
}: {
  junctionObjectMetadataId: string;
  direction: JunctionDirection;
  findObject: (id: string) => TObject | undefined;
}): {
  junctionObjectMetadata?: TObject;
  sourceField?: never;
  targetFields: [];
  isMorphRelation: false;
  direction: JunctionDirection;
  isValid: false;
} => {
  const junctionObjectMetadata = findObject(junctionObjectMetadataId);

  return {
    ...(isDefined(junctionObjectMetadata) ? { junctionObjectMetadata } : {}),
    targetFields: [],
    isMorphRelation: false,
    direction,
    isValid: false,
  };
};

export const resolveJunctionConfig = <TObject extends JunctionObject>({
  settings,
  relationObjectMetadataId,
  relationTargetFieldMetadataId,
  sourceObjectMetadataId,
  findObject,
}: Parameters<typeof getJunctionConfig<TObject>>[0]) => {
  const forwardJunctionConfig = getJunctionConfig<TObject>({
    settings,
    relationObjectMetadataId,
    relationTargetFieldMetadataId,
    sourceObjectMetadataId,
    findObject,
  });

  const isConfiguredOnCurrentField = hasJunctionTargetFieldId(settings);

  if (isConfiguredOnCurrentField) {
    if (forwardJunctionConfig?.isValid) {
      return toValidResolvedJunctionConfig<TObject>({
        config: forwardJunctionConfig,
        direction: 'forward',
      });
    }

    return getInvalidResolvedJunctionConfig({
      junctionObjectMetadataId: relationObjectMetadataId,
      direction: 'forward',
      findObject,
    });
  }

  const reverseJunctionResolution = resolveReverseJunctionConfig<TObject>({
    junctionObjectMetadataId: relationObjectMetadataId,
    relationTargetFieldMetadataId,
    sourceObjectMetadataId,
    findObject,
  });

  if (
    reverseJunctionResolution.status === 'ambiguous' ||
    reverseJunctionResolution.status === 'invalid'
  ) {
    return getInvalidResolvedJunctionConfig({
      junctionObjectMetadataId: relationObjectMetadataId,
      direction: 'reverse',
      findObject,
    });
  }

  const reverseJunctionConfig =
    reverseJunctionResolution.status === 'resolved'
      ? reverseJunctionResolution.junctionConfig
      : null;

  if (reverseJunctionConfig?.isConfiguredOnOwningSide) {
    return toValidResolvedJunctionConfig<TObject>({
      config: reverseJunctionConfig,
      direction: 'reverse',
    });
  }

  if (isDefined(forwardJunctionConfig) && isDefined(reverseJunctionConfig)) {
    return getInvalidResolvedJunctionConfig({
      junctionObjectMetadataId: relationObjectMetadataId,
      direction: 'reverse',
      findObject,
    });
  }

  if (isDefined(forwardJunctionConfig)) {
    return !forwardJunctionConfig.isValid
      ? getInvalidResolvedJunctionConfig({
          junctionObjectMetadataId: relationObjectMetadataId,
          direction: 'forward',
          findObject,
        })
      : toValidResolvedJunctionConfig<TObject>({
          config: forwardJunctionConfig,
          direction: 'forward',
        });
  }

  if (isDefined(reverseJunctionConfig)) {
    return toValidResolvedJunctionConfig<TObject>({
      config: reverseJunctionConfig,
      direction: 'reverse',
    });
  }

  return null;
};
