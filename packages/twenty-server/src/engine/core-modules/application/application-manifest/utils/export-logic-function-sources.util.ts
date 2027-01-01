import {
  type LogicFunctionManifest,
  isRestorableApplicationSourcePath,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { fromFlatLogicFunctionToLogicFunctionManifest } from 'src/engine/core-modules/application/application-manifest/converters/from-flat-logic-function-to-logic-function-manifest.util';
import { type ApplicationSourceService } from 'src/engine/core-modules/application/application-manifest/services/application-source.service';
import { type ApplicationExportFileBudget } from 'src/engine/core-modules/application/application-manifest/types/application-export-file-budget.type';
import { type ApplicationExportFile } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { getApplicationSourceResources } from 'src/engine/core-modules/application/application-manifest/utils/get-application-source-resources.util';
import { sortFlatEntitiesByUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/sort-flat-entities-by-universal-identifier.util';
import { ApplicationException } from 'src/engine/core-modules/application/application.exception';
import { createExportCoverage } from 'src/engine/core-modules/application/application-manifest/utils/create-export-coverage.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { StreamSizeExceededError } from 'src/utils/stream-size-exceeded-error';

export const exportLogicFunctionSources = async ({
  workspaceId,
  applicationUniversalIdentifier,
  applicationAllFlatEntityMaps,
  allFlatEntityMaps,
  shouldIncludeLogicFunctionSources,
  fileBudget,
  exportedFiles,
  readSource,
}: {
  workspaceId: string;
  applicationUniversalIdentifier: string;
  applicationAllFlatEntityMaps: AllFlatEntityMaps;
  allFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps'
  >;
  shouldIncludeLogicFunctionSources: boolean;
  fileBudget: ApplicationExportFileBudget;
  exportedFiles: ApplicationExportFile[];
  readSource: ApplicationSourceService['read'];
}) => {
  const logicFunctions: LogicFunctionManifest[] = [];
  const files: ApplicationExportFile[] = [];
  const coverage = createExportCoverage();
  if (!shouldIncludeLogicFunctionSources) {
    return { logicFunctions, files, coverage: coverage.entries };
  }
  for (const logicFunction of sortFlatEntitiesByUniversalIdentifier(
    applicationAllFlatEntityMaps.flatLogicFunctionMaps,
  )) {
    const { universalIdentifier } = logicFunction;
    const addUnsupported = (reason: string) =>
      coverage.addUnsupported('logicFunction', { universalIdentifier }, reason);
    if (!isRestorableApplicationSourcePath(logicFunction.sourceHandlerPath)) {
      addUnsupported('source path cannot be restored inside an application');
      continue;
    }
    if (!logicFunction.isBuildUpToDate) {
      addUnsupported(
        'logic function sources changed since the last build; apply the application again',
      );
      continue;
    }
    const manifest = fromFlatLogicFunctionToLogicFunctionManifest({
      logicFunction,
      flatTriggerMaps: applicationAllFlatEntityMaps.flatTriggerMaps,
      flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
      flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
    });
    if (!isDefined(manifest)) {
      addUnsupported(
        'logic function build checksum is missing; apply the application again',
      );
      continue;
    }
    try {
      const existingFiles = [...exportedFiles, ...files];
      const inventory = await readSource({
        workspaceId,
        applicationUniversalIdentifier,
        resource: getApplicationSourceResources({
          manifest: { logicFunctions: [manifest] },
          flatLogicFunctionMaps:
            applicationAllFlatEntityMaps.flatLogicFunctionMaps,
        })[0],
        remainingBytes: fileBudget.remainingBytes,
        exportedFiles: existingFiles,
      });
      if (!isDefined(inventory)) {
        addUnsupported(
          'logic function source inventory is missing; apply the application with the current CLI to store its sources',
        );
        continue;
      }
      const newFiles = inventory.files.filter(
        (file) =>
          !existingFiles.some((existing) => existing.path === file.path),
      );
      const encodedBytes = Buffer.byteLength(JSON.stringify(newFiles));
      if (encodedBytes > fileBudget.remainingBytes) {
        addUnsupported(
          'Logic function sources exceed the remaining shared file export budget.',
        );
        continue;
      }
      fileBudget.remainingBytes -= encodedBytes;
      logicFunctions.push({
        ...manifest,
        sourceFiles: inventory.sourceFiles,
      });
      files.push(...newFiles);
      coverage.addExported('logicFunction', { universalIdentifier });
    } catch (error) {
      if (
        !(error instanceof StreamSizeExceededError) &&
        !(error instanceof ApplicationException)
      ) {
        throw error;
      }
      addUnsupported(error.message);
    }
  }
  return { logicFunctions, files, coverage: coverage.entries };
};
