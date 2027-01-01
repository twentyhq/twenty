import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export type WorkflowValidationApplicationContext = {
  applicationId: string;
  applicationUniversalIdentifier?: string;
  flatEventMetadataMaps: FlatEntityMaps<FlatEventMetadata>;
  buildCode?: (code: string) => Promise<unknown>;
};

export type WorkflowValidationContext = {
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  objectIdByNameSingular: Record<string, string>;
  application: WorkflowValidationApplicationContext | null;
};
