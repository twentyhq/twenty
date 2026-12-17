import { Injectable } from '@nestjs/common';

import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { FileTextExtractionException } from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { FileTextExtractionService } from 'src/engine/core-modules/file-text-extraction/services/file-text-extraction.service';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { isFieldHoldingFiles } from 'src/engine/core-modules/file/files-field/utils/is-field-holding-files.util';
import { readFilesValue } from 'src/engine/core-modules/file/files-field/utils/read-files-value.util';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { ReadFileInputZodSchema } from 'src/engine/core-modules/tool/tools/read-file-tool/read-file-tool.schema';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { findFlatFieldMetadataByName } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-flat-field-metadata-by-name.util';
import { getObjectMetadataIdByName } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-object-metadata-id-by-name.util';

const FAILURE_MESSAGE = 'Could not read this file';

const SignedFilesZodSchema = z.array(
  z.object({ fileId: z.string(), label: z.string(), url: z.string() }),
);

const failure = (error: string): ToolOutput => ({
  success: false,
  message: FAILURE_MESSAGE,
  error,
});

@Injectable()
export class ReadFileTool implements Tool {
  description =
    'Read a file of a record, from a files field such as the "file" field of an attachment, or the files of a rich text field such as the body of a note. The content of an image or a PDF is added to the conversation right after this call. Word, Excel, CSV and other text files are returned as text, one part at a time: when the result has a nextOffset, call again with it (and with nextSheetName for Excel) to read the next part. For other file types, pass the url of the file to code_interpreter instead.';
  inputSchema = ReadFileInputZodSchema;

  constructor(
    private readonly fileService: FileService,
    private readonly findRecordsService: FindRecordsService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly fileTextExtractionService: FileTextExtractionService,
  ) {}

  async execute(
    parameters: ToolInput,
    context: ToolExecutionContext,
  ): Promise<ToolOutput> {
    const parseResult = ReadFileInputZodSchema.safeParse(parameters);

    if (!parseResult.success) {
      return failure(parseResult.error.message);
    }

    if (!isDefined(context.authContext)) {
      return failure('Reading a file needs an authenticated request.');
    }

    const { objectName, recordId, fieldName, fileId, offset, sheetName } =
      parseResult.data;

    const fileNotFound = failure(
      `No file ${fileId} in the field "${fieldName}" of this record.`,
    );

    const field = await this.findFieldHoldingFiles({
      workspaceId: context.workspaceId,
      objectName,
      fieldName,
    });

    if (!isDefined(field)) {
      return fileNotFound;
    }

    const findResult = await this.findRecordsService.execute({
      objectName,
      filter: { id: { eq: recordId } },
      select: [fieldName],
      limit: 1,
      authContext: context.authContext,
      shouldBuildEffectiveSelectFields: true,
    });

    if (!findResult.success) {
      return failure(findResult.error ?? findResult.message);
    }

    const record = findResult.result?.records[0];

    const filesOfField = SignedFilesZodSchema.safeParse(
      isPlainObject(record) ? readFilesValue({ record, field }) : undefined,
    );

    if (!filesOfField.success) {
      return fileNotFound;
    }

    const fileOfField = filesOfField.data.find(
      (file) => file.fileId === fileId,
    );

    if (!isDefined(fileOfField)) {
      return fileNotFound;
    }

    const file = await this.fileService.getFileBySignedUrl({
      fileUrl: fileOfField.url,
      workspaceId: context.workspaceId,
    });

    if (!isDefined(file) || file.id !== fileId) {
      return fileNotFound;
    }

    if (
      file.mimeType.startsWith('image/') ||
      file.mimeType === 'application/pdf'
    ) {
      return {
        success: true,
        message: `The content of ${fileOfField.label} follows this tool result`,
        modelInputFile: {
          url: fileOfField.url,
          filename: fileOfField.label,
          mediaType: file.mimeType,
          textOffset: offset,
        },
      };
    }

    return this.readFileText({
      file,
      label: fileOfField.label,
      workspaceId: context.workspaceId,
      offset,
      sheetName,
    });
  }

  private async readFileText({
    file,
    label,
    workspaceId,
    offset,
    sheetName,
  }: {
    file: FileEntity;
    label: string;
    workspaceId: string;
    offset?: number;
    sheetName?: string;
  }): Promise<ToolOutput> {
    try {
      const filePart = await this.fileTextExtractionService.extractFileTextPart(
        {
          file,
          workspaceId,
          offset,
          sheetName,
        },
      );

      return {
        success: true,
        message: `Text of ${label}`,
        result: filePart,
      };
    } catch (error) {
      if (error instanceof FileTextExtractionException) {
        return failure(error.message);
      }

      throw error;
    }
  }

  private async findFieldHoldingFiles({
    workspaceId,
    objectName,
    fieldName,
  }: {
    workspaceId: string;
    objectName: string;
    fieldName: string;
  }): Promise<OrmFlatFieldMetadata | undefined> {
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatObjectMetadataMaps', 'flatFieldMetadataMaps'],
        },
      );

    const objectMetadataId = getObjectMetadataIdByName({
      flatObjectMetadataMaps,
      objectName,
    });

    if (!isDefined(objectMetadataId)) {
      return undefined;
    }

    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: objectMetadataId,
      flatEntityMaps: flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      return undefined;
    }

    const field = findFlatFieldMetadataByName({
      fieldName,
      flatObjectMetadata,
      flatFieldMetadataMaps,
    });

    return isDefined(field) && isFieldHoldingFiles(field) ? field : undefined;
  }
}
