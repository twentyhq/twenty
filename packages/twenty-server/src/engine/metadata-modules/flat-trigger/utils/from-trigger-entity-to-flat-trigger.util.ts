import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { fromTriggerSettingsToUniversalTriggerSettings } from 'src/engine/metadata-modules/flat-trigger/utils/from-trigger-settings-to-universal-trigger-settings.util';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

type FromTriggerEntityToFlatTriggerArgs =
  FromEntityToFlatEntityArgs<'trigger'> & {
    objectMetadataUniversalIdentifierById: Partial<Record<string, string>>;
    fieldMetadataUniversalIdentifierById: Partial<Record<string, string>>;
  };

export const fromTriggerEntityToFlatTrigger = (
  args: FromTriggerEntityToFlatTriggerArgs,
): FlatTrigger => {
  const {
    entity: triggerEntity,
    objectMetadataUniversalIdentifierById,
    fieldMetadataUniversalIdentifierById,
  } = args;

  const triggerScalarEntity = fromEntityToScalarEntity({
    metadataName: 'trigger',
    entity: triggerEntity,
  });

  const relationUniversalIdentifiers =
    resolveManyToOneRelationIdsToUniversalIdentifiers({
      metadataName: 'trigger',
      ...args,
    });

  return {
    ...triggerScalarEntity,
    ...relationUniversalIdentifiers,
    universalSettings: fromTriggerSettingsToUniversalTriggerSettings({
      settings: triggerEntity.settings,
      objectMetadataUniversalIdentifierById,
      fieldMetadataUniversalIdentifierById,
    }),
  };
};
