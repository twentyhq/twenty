import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';

export type DatabaseEventTriggerManifestLookupField = Pick<
  UniversalFlatFieldMetadata,
  | 'universalIdentifier'
  | 'name'
  | 'type'
  | 'objectMetadataUniversalIdentifier'
  | 'universalSettings'
  | 'relationTargetObjectMetadataUniversalIdentifier'
  | 'isActive'
>;

// Maps are listed by priority: the app's own entities first, then the workspace's
export type DatabaseEventTriggerManifestLookup = {
  objectMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          UniversalFlatObjectMetadata,
          'universalIdentifier' | 'nameSingular'
        >
      >
    >;
  }[];
  fieldMaps: {
    byUniversalIdentifier: Partial<
      Record<string, DatabaseEventTriggerManifestLookupField>
    >;
  }[];
};
