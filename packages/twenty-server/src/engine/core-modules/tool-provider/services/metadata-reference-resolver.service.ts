import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type MetadataReference = {
  id?: string | null;
  name?: string | null;
  argumentName?: string;
};

type FieldReference = MetadataReference & { objectMetadataId: string };

export type MetadataReferenceResolver = Awaited<
  ReturnType<MetadataReferenceResolverService['load']>
>;

@Injectable()
export class MetadataReferenceResolverService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  // Reads the metadata once, so a tool can resolve every reference of a call from it
  async load(workspaceId: string) {
    const { flatObjectMetadataMaps, flatFieldMetadataMapsOrm } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMapsOrm',
      ]);

    const objectIdOrThrow = ({ id, name, argumentName }: MetadataReference) =>
      resolveObjectMetadataReferenceOrThrow({
        objectMetadataId: id,
        objectName: name,
        flatObjectMetadataMaps,
        argumentName,
      });

    const fieldIdOrThrow = ({
      id,
      name,
      objectMetadataId,
      argumentName,
    }: FieldReference) =>
      resolveFieldMetadataReferenceOrThrow({
        fieldMetadataId: id,
        fieldName: name,
        objectMetadataId,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps: flatFieldMetadataMapsOrm,
        argumentName,
      });

    // Without a name the id passes through as given: undefined leaves the reference unchanged, null clears it
    const optionalFieldIdOrThrow = (reference: FieldReference) =>
      isNonEmptyString(reference.name) && !isDefined(reference.id)
        ? fieldIdOrThrow(reference)
        : reference.id;

    const relationTargetObjectId = (
      fieldMetadataId: string | null | undefined,
    ) =>
      isDefined(fieldMetadataId)
        ? (findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMapsOrm,
          })?.relationTargetObjectMetadataId ?? undefined)
        : undefined;

    return {
      objectIdOrThrow,
      fieldIdOrThrow,
      optionalFieldIdOrThrow,
      relationTargetObjectId,
    };
  }
}
