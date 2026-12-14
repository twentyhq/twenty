import { Injectable } from '@nestjs/common';

import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { isFieldHoldingFiles } from 'src/engine/core-modules/file/files-field/utils/is-field-holding-files.util';
import { readFilesValue } from 'src/engine/core-modules/file/files-field/utils/read-files-value.util';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { FILE_TEXT_SOURCE_MAX_SIZE_BYTES } from 'src/engine/core-modules/tool/file-text-extraction/constants/file-text-source-max-size-bytes.constant';
import { extractFileTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-file-text-or-throw.util';
import { ReadFileInputZodSchema } from 'src/engine/core-modules/tool/tools/read-file-tool/read-file-tool.schema';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type ToolInput } from 'src/engine/core-modules/tool/types/tool-input.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type Tool } from 'src/engine/core-modules/tool/types/tool.type';
import { streamToBuffer } from 'src/utils/stream-to-buffer';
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
    'Read a file of a record, from a files field such as the "file" field of an attachment, or the files of a rich text field such as the body of a note. An image or a PDF is added to the conversation right after this call. A Word, Excel, PowerPoint, CSV or text file comes back as text. A long text comes in parts: when nextOffset is returned, call again with it as offset to read the next part. For other file types, pass the url of the file to code_interpreter instead.';
  inputSchema = ReadFileInputZodSchema;

  constructor(
    private readonly fileService: FileService,
    private readonly findRecordsService: FindRecordsService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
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

    const { objectName, recordId, fieldName, fileId, offset } =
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
      offset,
      workspaceId: context.workspaceId,
    });
  }

  private async readFileText({
    file,
    label,
    offset,
    workspaceId,
  }: {
    file: FileEntity;
    label: string;
    offset?: number;
    workspaceId: string;
  }): Promise<ToolOutput> {
    if (file.size > FILE_TEXT_SOURCE_MAX_SIZE_BYTES) {
      return failure(
        `${label} is larger than ${FILE_TEXT_SOURCE_MAX_SIZE_BYTES / 1024 / 1024}MB, so its text cannot be read.`,
      );
    }

    const fileStream = await this.fileService.getFileStream({
      file,
      workspaceId,
    });

    if (!isDefined(fileStream)) {
      return failure(`${label} could not be loaded.`);
    }

    try {
      const fileText = await extractFileTextOrThrow({
        buffer: await streamToBuffer(fileStream.stream),
        mimeType: file.mimeType,
        offset,
      });

      if (!isDefined(fileText)) {
        return failure(`The text of ${file.mimeType} files cannot be read.`);
      }

      return {
        success: true,
        message: `Read the text of ${label}`,
        result: fileText,
      };
    } catch (error) {
      return failure(
        `The text of ${label} could not be read: ${error instanceof Error ? error.message : String(error)}`,
      );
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
