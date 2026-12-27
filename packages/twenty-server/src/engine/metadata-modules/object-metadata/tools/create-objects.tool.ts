import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { normalizeIconName } from 'src/engine/core-modules/tool-provider/utils/normalize-icon-name.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { OBJECT_METADATA_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/object-metadata/constants/object-metadata-write-access-policy.constant';
import { ObjectMetadataService } from 'src/engine/metadata-modules/object-metadata/object-metadata.service';
import { createObjectMetadataInputSchema } from 'src/engine/metadata-modules/object-metadata/tools/schemas/create-object-metadata-input.schema';

const createObjectsInputSchema = z.strictObject({
  objects: z
    .array(createObjectMetadataInputSchema)
    .min(1)
    .max(20)
    .describe('Objects to create (max 20).'),
});

@DefineTool({
  name: 'create_objects',
  category: ToolCategory.METADATA,
  accessPolicy: OBJECT_METADATA_WRITE_ACCESS_POLICY,
  icon: 'IconSettings',
  description:
    'Create objects in the workspace data model. Each object is created in turn; if one fails, the ones before it stay created and the error names the failing one. Add their fields with create_fields.',
})
export class CreateObjectsTool extends BaseTool<
  typeof createObjectsInputSchema
> {
  readonly inputSchema = createObjectsInputSchema;

  constructor(private readonly objectMetadataService: ObjectMetadataService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof createObjectsInputSchema>): Promise<ToolOutput> {
    const createdObjects: {
      id: string;
      nameSingular: string;
      labelSingular: string;
    }[] = [];

    // each creation runs its own migration, and concurrent ones race on the workspace schema
    for (const { icon, ...createObjectInput } of input.objects) {
      try {
        const flatObjectMetadata =
          await this.objectMetadataService.createOneObject({
            createObjectInput: {
              ...createObjectInput,
              icon: normalizeIconName(icon),
            },
            workspaceId,
          });

        createdObjects.push({
          id: flatObjectMetadata.id,
          nameSingular: flatObjectMetadata.nameSingular,
          labelSingular: flatObjectMetadata.labelSingular,
        });
      } catch (error) {
        throw new ToolPartialResultError({
          partialOutput: {
            message: `Confirmed ${createdObjects.length} of ${input.objects.length} object creations. Stopped on "${createObjectInput.nameSingular}". Check this object before continuing. Do not recreate confirmed objects.`,
            result: {
              objects: createdObjects,
              unattemptedObjectNames: input.objects
                .slice(createdObjects.length + 1)
                .map((object) => object.nameSingular),
            },
          },
          failure: error,
        });
      }
    }

    return {
      success: true,
      message: `Created ${createdObjects.length} object(s).`,
      result: { objects: createdObjects },
    };
  }
}
