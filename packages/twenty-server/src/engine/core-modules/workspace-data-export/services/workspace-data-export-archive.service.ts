import { Injectable } from '@nestjs/common';

import { type Archiver, ZipArchive } from 'archiver';
import { once } from 'events';
import { PassThrough, pipeline, Readable } from 'stream';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IsNull, Like, MoreThan } from 'typeorm';

import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { fileFolderConfigs } from 'src/engine/core-modules/file/interfaces/file-folder.interface';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { WORKSPACE_DATA_EXPORT_FILE_BATCH_SIZE } from 'src/engine/core-modules/workspace-data-export/constants/workspace-data-export.constant';
import { type WorkspaceDataExportState } from 'src/engine/core-modules/workspace-data-export/types/workspace-data-export-state.type';
import { buildWorkspaceDataExportFileNames } from 'src/engine/core-modules/workspace-data-export/utils/build-workspace-data-export-file-names.util';
import { buildWorkspaceDataExportObjects } from 'src/engine/core-modules/workspace-data-export/utils/build-workspace-data-export-objects.util';
import { buildWorkspaceDataExportResource } from 'src/engine/core-modules/workspace-data-export/utils/build-workspace-data-export-resource.util';
import { WorkspaceDataExportException } from 'src/engine/core-modules/workspace-data-export/workspace-data-export.exception';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

type ArchiveState = Pick<
  WorkspaceDataExportState,
  'workspaceName' | 'objects' | 'partsByObject'
>;

type ExportedFile = Pick<FileEntity, 'id' | 'path' | 'mimeType' | 'size'> & {
  entryName: string | null;
};

@Injectable()
export class WorkspaceDataExportArchiveService {
  constructor(
    @InjectWorkspaceScopedRepository(FileEntity)
    private readonly fileRepository: WorkspaceScopedRepository<FileEntity>,
    private readonly fileStorageService: FileStorageService,
  ) {}

  async writeArchive({
    workspaceId,
    exportId,
    state,
    onEntryAdded,
  }: {
    workspaceId: string;
    exportId: string;
    state: ArchiveState;
    onEntryAdded: () => Promise<void>;
  }): Promise<number> {
    const archive = new ZipArchive({ zlib: { level: 1 } });
    const archiveBody = new PassThrough();

    pipeline(archive, archiveBody, () => undefined);

    const upload = this.fileStorageService.writeFileStream({
      ...buildWorkspaceDataExportResource({
        workspaceId,
        exportId,
        file: { type: 'archive' },
      }),
      stream: archiveBody,
      mimeType: 'application/zip',
    });
    const failure = new Promise<never>((_, reject) => {
      archive.once('error', reject);
      upload.catch(reject);
    });

    failure.catch(() => undefined);

    try {
      for (const object of state.objects) {
        const parts = state.partsByObject[object.nameSingular];

        if (!isNonEmptyArray(parts)) {
          throw new WorkspaceDataExportException({
            message: `Export ${exportId} has no part for ${object.nameSingular}`,
            code: 'EXPORT_INCOMPLETE',
          });
        }

        const fileNames = buildWorkspaceDataExportFileNames({
          nameSingular: object.nameSingular,
          partCount: parts.length,
        });

        for (const [partIndex, part] of parts.entries()) {
          await this.appendEntry({
            archive,
            failure,
            name: fileNames[partIndex],
            source: await this.fileStorageService.readFile(
              buildWorkspaceDataExportResource({
                workspaceId,
                exportId,
                file: { type: 'part', partName: part.name },
              }),
            ),
          });
          await onEntryAdded();
        }
      }

      const exportedFiles = await this.appendFiles({
        workspaceId,
        archive,
        failure,
        onEntryAdded,
      });

      await this.appendEntry({
        archive,
        failure,
        name: 'manifest.json',
        source: JSON.stringify(
          this.buildManifest({ workspaceId, state, exportedFiles }),
          null,
          2,
        ),
      });

      await Promise.all([archive.finalize(), upload]);
    } catch (error) {
      archive.destroy(error);
      throw error;
    }

    return archive.pointer();
  }

  private async appendFiles({
    workspaceId,
    archive,
    failure,
    onEntryAdded,
  }: {
    workspaceId: string;
    archive: Archiver;
    failure: Promise<never>;
    onEntryAdded: () => Promise<void>;
  }): Promise<ExportedFile[]> {
    const exportedFileFolders = Object.values(FileFolder).filter(
      (fileFolder) =>
        fileFolderConfigs[fileFolder].isIncludedInWorkspaceDataExport,
    );
    const exportedFiles: ExportedFile[] = [];
    let lastFileId: string | undefined;

    for (;;) {
      const files = await this.fileRepository.find(workspaceId, {
        select: ['id', 'path', 'mimeType', 'size', 'applicationId'],
        where: exportedFileFolders.map((fileFolder) => ({
          path: Like(`${fileFolder}/%`),
          status: FILE_STATUS.UPLOADED,
          remoteOrigin: IsNull(),
          ...(isDefined(lastFileId) ? { id: MoreThan(lastFileId) } : {}),
        })),
        order: { id: 'ASC' },
        take: WORKSPACE_DATA_EXPORT_FILE_BATCH_SIZE,
      });

      for (const file of files) {
        const { applicationId: _applicationId, ...fileMetadata } = file;
        const source = await this.readFileOrNull({ workspaceId, file });

        if (!isDefined(source)) {
          exportedFiles.push({ ...fileMetadata, entryName: null });
          continue;
        }

        const entryName = `files/${file.path}`;

        await this.appendEntry({ archive, failure, name: entryName, source });
        await onEntryAdded();
        exportedFiles.push({ ...fileMetadata, entryName });
      }

      if (files.length < WORKSPACE_DATA_EXPORT_FILE_BATCH_SIZE) {
        return exportedFiles;
      }

      lastFileId = files[files.length - 1].id;
    }
  }

  // A file row whose content is missing from storage must not fail the whole export
  private async readFileOrNull({
    workspaceId,
    file,
  }: {
    workspaceId: string;
    file: Pick<FileEntity, 'applicationId' | 'path'>;
  }): Promise<Readable | null> {
    try {
      return await this.fileStorageService.readFileByEntity({
        workspaceId,
        file,
      });
    } catch (error) {
      if (
        error instanceof FileStorageException &&
        error.code === FileStorageExceptionCode.FILE_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  private buildManifest({
    workspaceId,
    state,
    exportedFiles,
  }: {
    workspaceId: string;
    state: ArchiveState;
    exportedFiles: ExportedFile[];
  }) {
    return {
      workspaceId,
      workspaceName: state.workspaceName,
      exportedAt: new Date().toISOString(),
      objects: buildWorkspaceDataExportObjects({
        ...state,
        completedObjectCount: state.objects.length,
      }).map(({ isExported: _isExported, ...object }) => ({
        ...object,
        files: buildWorkspaceDataExportFileNames({
          nameSingular: object.nameSingular,
          partCount: state.partsByObject[object.nameSingular].length,
        }),
      })),
      exportedFiles,
    };
  }

  private async appendEntry({
    archive,
    failure,
    name,
    source,
  }: {
    archive: Archiver;
    failure: Promise<never>;
    name: string;
    source: Readable | string;
  }): Promise<void> {
    const entryWritten = once(archive, 'entry');

    if (source instanceof Readable) {
      source.once('error', (error) => archive.destroy(error));
    }

    archive.append(source, { name });
    await Promise.race([entryWritten, failure]);
  }
}
