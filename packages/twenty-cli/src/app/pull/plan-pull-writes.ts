import { type ManifestEntityKey } from '@/app/source/extract-define-entity';
import { collectIdentifiers } from '@/app/pull/collect-identifiers';
import { ENTITY_KEY_BY_KIND } from '@/app/pull/entity-key-by-kind.constant';
import {
  type PullEntity,
  type PullEntityKind,
} from '@/app/pull/build-pull-entities';
import { resolvePullFileNameCollisions } from '@/app/pull/resolve-pull-file-name-collisions';
import { type ScannedSourceFile } from '@/app/source/scan-project-source-files';
import {
  type PullDerivedUniversalIdentifiers,
  writePullEntityFile,
} from '@/app/pull/write-pull-entity-file';
import { dirname, posix } from 'node:path';
import { isDefined } from 'twenty-shared/utils';

export type PullWriteKind =
  | PullEntityKind
  | 'translation'
  | 'dependency'
  | 'publicAsset'
  | 'source';

export type PullWrite<TContent extends string | Buffer = string | Buffer> = {
  kind: PullWriteKind;
  universalIdentifier: string;
  relativePath: string;
  content: TContent;
  requiredSdkExports: string[];
  isRegeneration: boolean;
};

export type PullDeletion = {
  universalIdentifier: string;
  relativePath: string;
};

export type PullWritePlan = {
  writes: PullWrite[];
  unchanged: PullEntity[];
  deletions: PullDeletion[];
  codeStepFileDeletions: PullDeletion[];
  localOnlyRelativePaths: string[];
};

const toReservationKey = (relativePath: string): string =>
  relativePath.toLowerCase();

const toPosixPath = (value: string): string => value.split('\\').join('/');

const findExistingFolderForKind = ({
  scannedFiles,
  entityKey,
}: {
  scannedFiles: ScannedSourceFile[];
  entityKey: ManifestEntityKey;
}): string | null => {
  const folderCounts = new Map<string, number>();

  for (const scannedFile of scannedFiles) {
    if (scannedFile.entityKey !== entityKey) {
      continue;
    }

    const folder = toPosixPath(dirname(scannedFile.relativePath));

    folderCounts.set(folder, (folderCounts.get(folder) ?? 0) + 1);
  }

  const sortedFolders = [...folderCounts.entries()].sort(
    ([leftFolder, leftCount], [rightFolder, rightCount]) =>
      rightCount - leftCount || leftFolder.localeCompare(rightFolder),
  );

  return sortedFolders[0]?.[0] ?? null;
};

const reserveRelativePath = ({
  folder,
  fileBaseName,
  fileSuffix,
  universalIdentifier,
  takenRelativePaths,
}: {
  folder: string;
  fileBaseName: string;
  fileSuffix: string;
  universalIdentifier: string;
  takenRelativePaths: Set<string>;
}): string => {
  const identifierPrefix = universalIdentifier.slice(0, 8);
  const candidates = [
    fileBaseName,
    `${identifierPrefix}-${fileBaseName}`,
    ...Array.from(
      { length: 100 },
      (_unused, index) => `${identifierPrefix}-${fileBaseName}-${index + 2}`,
    ),
  ];

  for (const candidate of candidates) {
    const candidatePath = posix.join(folder, `${candidate}${fileSuffix}`);

    if (!takenRelativePaths.has(toReservationKey(candidatePath))) {
      return candidatePath;
    }
  }

  throw new Error(
    `Could not find a free file name for ${universalIdentifier} in ${folder}`,
  );
};

const findExistingSourceFile = ({
  entity,
  applicationFile,
  scannedFileByUniversalIdentifier,
}: {
  entity: PullEntity;
  applicationFile: ScannedSourceFile | undefined;
  scannedFileByUniversalIdentifier: Map<string, ScannedSourceFile>;
}): ScannedSourceFile | undefined =>
  entity.kind === 'application'
    ? applicationFile
    : scannedFileByUniversalIdentifier.get(
        entity.universalIdentifier.toLowerCase(),
      );

export const planPullWrites = ({
  entities,
  baseEntities,
  scannedFiles,
  workspaceUniversalIdentifiers,
  unreconciledUniversalIdentifiers,
  localCodeStepFilesByWorkflowPath,
  derivedUniversalIdentifiers,
}: {
  entities: PullEntity[];
  baseEntities: PullEntity[];
  scannedFiles: ScannedSourceFile[];
  workspaceUniversalIdentifiers: ReadonlySet<string>;
  unreconciledUniversalIdentifiers?: ReadonlySet<string>;
  localCodeStepFilesByWorkflowPath?: ReadonlyMap<string, PullDeletion[]>;
  derivedUniversalIdentifiers?: Omit<
    PullDerivedUniversalIdentifiers,
    'applicationRelativePath'
  >;
}): PullWritePlan => {
  const exportedUniversalIdentifiers = new Set(
    entities.map((entity) => entity.universalIdentifier.toLowerCase()),
  );
  const baseConfigByUniversalIdentifier = new Map(
    baseEntities.map((entity) => [
      entity.universalIdentifier,
      JSON.stringify(entity.config),
    ]),
  );
  const fileBaseNameByUniversalIdentifier =
    resolvePullFileNameCollisions(entities);

  const scannedFileByUniversalIdentifier = new Map<string, ScannedSourceFile>();
  const applicationFile = scannedFiles.find(
    (scannedFile) => scannedFile.entityKey === 'application',
  );

  for (const scannedFile of scannedFiles) {
    if (isDefined(scannedFile.universalIdentifier)) {
      scannedFileByUniversalIdentifier.set(
        scannedFile.universalIdentifier.toLowerCase(),
        scannedFile,
      );
    }
  }

  const writes: PullWrite[] = [];
  const unchanged: PullEntity[] = [];
  const usedRelativePaths = new Set<string>();
  const scannedRelativePaths = new Set(
    scannedFiles.map((scannedFile) =>
      toReservationKey(toPosixPath(scannedFile.relativePath)),
    ),
  );
  const takenRelativePaths = new Set(scannedRelativePaths);
  const staleCodeStepFiles: PullDeletion[] = [];

  const plannedReservationKeys = new Set<string>();

  const findLocalCodeStepFiles = (workflowPath: string): PullDeletion[] =>
    localCodeStepFilesByWorkflowPath?.get(workflowPath) ?? [];

  const applicationUniversalIdentifier = entities.find(
    (entity) => entity.kind === 'application',
  )?.universalIdentifier;
  const plannedRelativePathByUniversalIdentifier = new Map<string, string>();

  for (const entity of entities) {
    const existingSourceFile = findExistingSourceFile({
      entity,
      applicationFile,
      scannedFileByUniversalIdentifier,
    });
    const existingPath = isDefined(existingSourceFile)
      ? toPosixPath(existingSourceFile.relativePath)
      : undefined;

    const folder =
      findExistingFolderForKind({
        scannedFiles,
        entityKey: ENTITY_KEY_BY_KIND[entity.kind],
      }) ?? entity.defaultFolder;
    const fileBaseName =
      fileBaseNameByUniversalIdentifier.get(entity.universalIdentifier) ??
      entity.fileBaseName;
    const relativePath =
      existingPath ??
      reserveRelativePath({
        folder,
        fileBaseName,
        fileSuffix: entity.fileSuffix,
        universalIdentifier: entity.universalIdentifier,
        takenRelativePaths,
      });

    usedRelativePaths.add(relativePath);
    takenRelativePaths.add(toReservationKey(relativePath));
    plannedReservationKeys.add(toReservationKey(relativePath));

    plannedRelativePathByUniversalIdentifier.set(
      entity.universalIdentifier,
      relativePath,
    );

    const applicationRelativePath = isDefined(applicationUniversalIdentifier)
      ? plannedRelativePathByUniversalIdentifier.get(
          applicationUniversalIdentifier,
        )
      : undefined;

    const baseConfig = baseConfigByUniversalIdentifier.get(
      entity.universalIdentifier,
    );
    const localIdentifiers = new Set<string>();
    const exportedIdentifiers = new Set<string>();

    collectIdentifiers({
      value: existingSourceFile?.config,
      identifiers: localIdentifiers,
    });
    collectIdentifiers({
      value: entity.config,
      identifiers: exportedIdentifiers,
    });

    const hasDuplicatedDefinition = [...localIdentifiers].some(
      (identifier) =>
        !exportedIdentifiers.has(identifier) &&
        exportedUniversalIdentifiers.has(identifier),
    );

    if (
      isDefined(existingSourceFile) &&
      existingSourceFile.targetFunctionName === entity.definer &&
      !hasDuplicatedDefinition &&
      !unreconciledUniversalIdentifiers?.has(
        entity.universalIdentifier.toLowerCase(),
      ) &&
      isDefined(baseConfig) &&
      baseConfig === JSON.stringify(entity.config)
    ) {
      unchanged.push(entity);
      continue;
    }

    const previousCodeStepFiles = isDefined(existingPath)
      ? findLocalCodeStepFiles(existingPath)
      : [];
    const previousCodeStepReservationKeyByStep = new Map(
      previousCodeStepFiles.map((codeStepFile) => [
        codeStepFile.universalIdentifier.toLowerCase(),
        toReservationKey(codeStepFile.relativePath),
      ]),
    );

    const { codeStepFiles, ...definitionFile } = writePullEntityFile({
      entity,
      relativePath,
      isCodeStepPathAvailable: ({ relativePath, stepUniversalIdentifier }) => {
        const reservationKey = toReservationKey(relativePath);

        return (
          !takenRelativePaths.has(reservationKey) ||
          (!plannedReservationKeys.has(reservationKey) &&
            previousCodeStepReservationKeyByStep.get(
              stepUniversalIdentifier.toLowerCase(),
            ) === reservationKey)
        );
      },
      derivedUniversalIdentifiers:
        isDefined(derivedUniversalIdentifiers) &&
        isDefined(applicationRelativePath)
          ? { ...derivedUniversalIdentifiers, applicationRelativePath }
          : undefined,
    });

    writes.push({
      kind: entity.kind,
      universalIdentifier: entity.universalIdentifier,
      relativePath,
      ...definitionFile,
      isRegeneration: isDefined(existingPath),
    });

    for (const codeStepFile of codeStepFiles) {
      const codeStepReservationKey = toReservationKey(
        codeStepFile.relativePath,
      );

      writes.push({
        kind: entity.kind,
        ...codeStepFile,
        requiredSdkExports: [],
        isRegeneration: scannedRelativePaths.has(codeStepReservationKey),
      });
      usedRelativePaths.add(codeStepFile.relativePath);
      takenRelativePaths.add(codeStepReservationKey);
      plannedReservationKeys.add(codeStepReservationKey);
    }

    staleCodeStepFiles.push(...previousCodeStepFiles);
  }

  const deletions: PullDeletion[] = [];

  for (const baseUniversalIdentifier of baseConfigByUniversalIdentifier.keys()) {
    if (
      exportedUniversalIdentifiers.has(baseUniversalIdentifier.toLowerCase())
    ) {
      continue;
    }

    const scannedFile = scannedFileByUniversalIdentifier.get(
      baseUniversalIdentifier.toLowerCase(),
    );
    const relativePath = isDefined(scannedFile)
      ? toPosixPath(scannedFile.relativePath)
      : undefined;

    if (!isDefined(relativePath) || usedRelativePaths.has(relativePath)) {
      continue;
    }

    deletions.push({
      universalIdentifier: baseUniversalIdentifier,
      relativePath,
    });

    if (!workspaceUniversalIdentifiers.has(baseUniversalIdentifier)) {
      staleCodeStepFiles.push(...findLocalCodeStepFiles(relativePath));
    }
  }

  const localOnlyRelativePaths = scannedFiles
    .filter(
      (scannedFile) =>
        isDefined(scannedFile.universalIdentifier) &&
        !exportedUniversalIdentifiers.has(
          scannedFile.universalIdentifier.toLowerCase(),
        ) &&
        !baseConfigByUniversalIdentifier.has(scannedFile.universalIdentifier) &&
        !workspaceUniversalIdentifiers.has(scannedFile.universalIdentifier) &&
        !usedRelativePaths.has(toPosixPath(scannedFile.relativePath)),
    )
    .map((scannedFile) => toPosixPath(scannedFile.relativePath));

  return {
    writes,
    unchanged,
    deletions,
    codeStepFileDeletions: staleCodeStepFiles.filter(
      (codeStepFile) => !usedRelativePaths.has(codeStepFile.relativePath),
    ),
    localOnlyRelativePaths,
  };
};
