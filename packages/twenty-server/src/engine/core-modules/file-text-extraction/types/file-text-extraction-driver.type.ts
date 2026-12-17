import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { type FileEntity } from 'src/engine/core-modules/file/entities/file.entity';

export type FileTextExtractionDriver = {
  extractFileTextPart(params: {
    file: FileEntity;
    workspaceId: string;
    offset: number;
    sheetName?: string;
  }): Promise<FileTextPart>;
};
