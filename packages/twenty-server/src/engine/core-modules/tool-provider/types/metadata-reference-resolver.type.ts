import { type MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';

export type MetadataReferenceResolver = Awaited<
  ReturnType<MetadataReferenceResolverService['load']>
>;
