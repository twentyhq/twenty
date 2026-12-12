import { type EventManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatEventMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-event-metadata.type';

export const fromFlatEventMetadataToEventManifest = ({
  flatEventMetadata,
}: {
  flatEventMetadata: Pick<
    UniversalFlatEventMetadata,
    'universalIdentifier' | 'name' | 'label' | 'description' | 'icon' | 'schema'
  >;
}): EventManifest => ({
  universalIdentifier: flatEventMetadata.universalIdentifier,
  name: flatEventMetadata.name,
  label: flatEventMetadata.label,
  ...(isDefined(flatEventMetadata.description)
    ? { description: flatEventMetadata.description }
    : {}),
  ...(isDefined(flatEventMetadata.icon)
    ? { icon: flatEventMetadata.icon }
    : {}),
  schema: flatEventMetadata.schema,
});
