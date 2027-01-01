import { type DatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/types/database-event-trigger-manifest-lookup.type';
import { type UniversalFlatEventMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-event-metadata.type';

export type FlatTriggerDerivationLookup = DatabaseEventTriggerManifestLookup & {
  eventMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          UniversalFlatEventMetadata,
          'universalIdentifier' | 'applicationUniversalIdentifier'
        >
      >
    >;
  }[];
};
