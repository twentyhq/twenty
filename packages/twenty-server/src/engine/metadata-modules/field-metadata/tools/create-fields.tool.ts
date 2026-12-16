import { ToolCategory } from 'twenty-shared/ai';
import { FIELD_TYPE_DEFAULT_ICONS } from 'twenty-shared/constants';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { normalizeIconName } from 'src/engine/core-modules/tool-provider/utils/normalize-icon-name.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { FIELD_METADATA_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/field-metadata/constants/field-metadata-write-access-policy.constant';
import { FieldMetadataService } from 'src/engine/metadata-modules/field-metadata/services/field-metadata.service';
import { createFieldMetadataInputSchema } from 'src/engine/metadata-modules/field-metadata/tools/schemas/create-field-metadata-input.schema';
import { normalizeRelationCreationPayloadIcon } from 'src/engine/metadata-modules/field-metadata/tools/utils/normalize-relation-creation-payload-icon.util';
import { resolveCreateFieldObjectReferences } from 'src/engine/metadata-modules/field-metadata/tools/utils/resolve-create-field-object-references.util';
import { MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';

const createFieldsInputSchema = z.strictObject({
  fields: z
    .array(createFieldMetadataInputSchema)
    .min(1)
    .max(20)
    .describe('Fields to create (max 20).'),
});

@DefineTool({
  name: 'create_fields',
  category: ToolCategory.METADATA,
  accessPolicy: FIELD_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Create fields on one or more objects, all in one migration: if one is invalid, none is created. A RELATION field needs relationCreationPayload and a MORPH_RELATION field (one field pointing to several objects) needs morphRelationsCreationPayload; their inverse fields on the target objects are created with them.',
})
export class CreateFieldsTool extends BaseTool<typeof createFieldsInputSchema> {
  readonly inputSchema = createFieldsInputSchema;

  constructor(
    private readonly fieldMetadataService: FieldMetadataService,
    private readonly metadataReferenceResolverService: MetadataReferenceResolverService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof createFieldsInputSchema>): Promise<ToolOutput> {
    const metadataReferences =
      await this.metadataReferenceResolverService.load(workspaceId);

    const flatFieldMetadatas = await this.fieldMetadataService.createManyFields(
      {
        createFieldInputs: input.fields
          .map((field) =>
            resolveCreateFieldObjectReferences({
              createFieldInput: field,
              metadataReferences,
            }),
          )
          .map(
            ({
              icon,
              relationCreationPayload,
              morphRelationsCreationPayload,
              ...createFieldInput
            }) => ({
              ...createFieldInput,
              icon:
                normalizeIconName(icon) ??
                FIELD_TYPE_DEFAULT_ICONS[createFieldInput.type],
              relationCreationPayload: normalizeRelationCreationPayloadIcon(
                relationCreationPayload,
              ),
              morphRelationsCreationPayload: morphRelationsCreationPayload?.map(
                normalizeRelationCreationPayloadIcon,
              ),
            }),
          ) as Parameters<
          typeof this.fieldMetadataService.createManyFields
        >[0]['createFieldInputs'],
        workspaceId,
      },
    );

    return {
      success: true,
      message: `Created ${flatFieldMetadatas.length} field(s).`,
      result: {
        fields: flatFieldMetadatas.map((flatFieldMetadata) => ({
          id: flatFieldMetadata.id,
          name: flatFieldMetadata.name,
          label: flatFieldMetadata.label,
          type: flatFieldMetadata.type,
          objectMetadataId: flatFieldMetadata.objectMetadataId,
        })),
      },
    };
  }
}
