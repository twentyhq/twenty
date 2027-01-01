import { planApplicationSourceWrites } from '@/app/pull/plan-application-source-writes';
import { planPublicAssetWrites } from '@/app/pull/plan-public-asset-writes';
import { FileFolder } from 'twenty-shared/types';
import { planSourceDefinitionWrites } from '@/app/pull/plan-source-definition-writes';
import { join } from 'node:path';
import { isDefined } from 'twenty-shared/utils';

import { getToolingErrorContext } from '@/app/get-tooling-error-context';
import { assertPullPaths } from '@/app/pull/assert-pull-paths';
import { collectIdentifiers } from '@/app/pull/collect-identifiers';
import { getOverwrittenLocalChanges } from '@/app/pull/get-overwritten-local-changes';
import { findLocalCodeStepFiles } from '@/app/pull/find-local-code-step-files';
import { prepareAppPull } from '@/app/pull/prepare-app-pull';
import { preparePullEntities } from '@/app/pull/prepare-pull-entities';
import { preserveNestedPullEntities } from '@/app/pull/preserve-nested-pull-entities';
import { findUndeclaredLogicFunctionTriggers } from '@/app/pull/find-undeclared-logic-function-triggers';
import { reconcilePullBaseManifest } from '@/app/pull/reconcile-pull-base-manifest';
import { createPullBaseWrite } from '@/app/pull/create-pull-base-write';
import { readTargetBoundPullBase } from '@/app/pull/read-target-bound-pull-base';
import { resolveApplicationIdentifierSource } from '@/app/pull/resolve-application-identifier-source';
import { resolveAppDerivedUniversalIdentifierHelpers } from '@/app/project/resolve-app-derived-universal-identifier-helpers';
import { restoreDeclaredAgentTriggerIdentifiers } from '@/app/pull/restore-declared-agent-trigger-identifiers';
import { resolveAppSystemPermissionFlag } from '@/app/project/resolve-app-system-permission-flag';
import { buildDerivedUniversalIdentifierCalls } from '@/app/pull/build-derived-universal-identifier-calls';
import { type PullAppOptions, type PullAppResult } from '@/app/pull/types';
import { type ToolingResult } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';
import { toPullManifest } from '@/app/pull/to-pull-manifest';
import { assertPullSdkExports } from '@/app/pull/assert-pull-sdk-exports';
import { applyPullWrites } from '@/app/pull/apply-pull-writes';
import { buildManifestEntityLabelByUniversalIdentifier } from '@/app/pull/build-manifest-entity-label-by-universal-identifier';
import { planPullWrites } from '@/app/pull/plan-pull-writes';
import { planDependencyWrites } from '@/app/pull/plan-dependency-writes';
import { planTranslationWrites } from '@/app/pull/plan-translation-writes';
import { scanProjectSourceFiles } from '@/app/source/scan-project-source-files';
import { updateSourceFingerprints } from '@/app/pull/update-source-fingerprints';

export const pullApplication = async (
  options: PullAppOptions,
): Promise<ToolingResult<PullAppResult>> => {
  const { appPath, signal } = options;
  try {
    const { applicationExport, target } = await prepareAppPull(options);
    const base = await readTargetBoundPullBase({
      appPath,
      target,
      applicationUniversalIdentifier:
        applicationExport.application.universalIdentifier,
    });
    const scannedFiles = await scanProjectSourceFiles({
      appPath,
      includeConfig: true,
      signal,
    });
    const manifest = restoreDeclaredAgentTriggerIdentifiers({
      manifest: toPullManifest(applicationExport.manifest),
      scannedFiles,
    });
    const baseManifest = isDefined(base.manifest)
      ? restoreDeclaredAgentTriggerIdentifiers({
          manifest: toPullManifest(base.manifest),
          scannedFiles,
        })
      : null;
    const unreconciledBaseIdentifiers = new Set(
      base.unreconciledUniversalIdentifiers,
    );
    const {
      entities,
      baseEntities,
      skipped: skippedEntities,
    } = preparePullEntities({
      manifest,
      baseManifest,
      scannedFiles,
      unreconciledUniversalIdentifiers: unreconciledBaseIdentifiers,
      systemPermissionFlag: resolveAppSystemPermissionFlag(appPath),
    });

    signal?.throwIfAborted();

    const workspaceUniversalIdentifiers = new Set(
      applicationExport.coverage.map((entry) => entry.universalIdentifier),
    );
    const localCodeStepFilesByWorkflowPath = await findLocalCodeStepFiles({
      appPath,
      scannedFiles,
      baseEntities,
    });
    const applicationUniversalIdentifier =
      applicationExport.application.universalIdentifier;
    const { source: applicationIdentifierSource, constantWrite } =
      await resolveApplicationIdentifierSource({
        appPath,
        applicationUniversalIdentifier,
        scannedFiles,
        exportedFiles: applicationExport.files,
      });
    const constantWrites = isDefined(constantWrite) ? [constantWrite] : [];
    const plan = planPullWrites({
      entities,
      baseEntities,
      scannedFiles,
      workspaceUniversalIdentifiers,
      unreconciledUniversalIdentifiers: unreconciledBaseIdentifiers,
      localCodeStepFilesByWorkflowPath,
      derivedUniversalIdentifiers: isDefined(applicationIdentifierSource)
        ? {
            applicationUniversalIdentifier,
            applicationIdentifierSource,
            callByUniversalIdentifier: buildDerivedUniversalIdentifierCalls({
              applicationUniversalIdentifier,
              manifests: [manifest, baseManifest].filter(isDefined),
              helpers: resolveAppDerivedUniversalIdentifierHelpers(appPath),
            }),
          }
        : undefined,
    });
    const protectedIdentifiers = new Set<string>();

    collectIdentifiers({ value: manifest, identifiers: protectedIdentifiers });
    collectIdentifiers({
      value: applicationExport.coverage,
      identifiers: protectedIdentifiers,
    });

    const frontComponentSourcePaths = scannedFiles
      .filter((file) => file.entityKey === 'frontComponents')
      .map((file) => join(appPath, file.relativePath));
    const translationPlan = await planTranslationWrites({
      appPath,
      manifest,
      baseManifest,
      frontComponentSourcePaths,
    });
    const safePlan = preserveNestedPullEntities({
      entities,
      baseEntities,
      protectedIdentifiers,
      writes: plan.writes,
      deletions: [
        ...plan.deletions.filter(
          (deletion) =>
            !protectedIdentifiers.has(
              deletion.universalIdentifier.toLowerCase(),
            ),
        ),
        ...plan.codeStepFileDeletions,
      ],
      scannedFiles,
    });
    const dependencyPlan = await planDependencyWrites({
      appPath,
      files: applicationExport.files.filter(
        (file) => file.folder === FileFolder.Dependencies,
      ),
      sourceFingerprints: base.sourceFingerprints,
      dependencyFingerprints: base.dependencyFingerprints,
    });
    const publicAssetPlan = await planPublicAssetWrites({
      appPath,
      files: applicationExport.files.filter(
        ({ folder }) => folder === FileFolder.PublicAsset,
      ),
      sourceFingerprints: base.sourceFingerprints,
      publicAssetFingerprints: base.publicAssetFingerprints,
    });
    const sourceDefinitionPlan = await planSourceDefinitionWrites({
      appPath,
      manifest,
      baseManifest,
      files: applicationExport.files,
      scannedFiles,
      protectedIdentifiers,
      remoteSourceFingerprints: base.remoteSourceFingerprints,
      sourceFingerprints: base.sourceFingerprints,
      reservedPaths: new Set(
        [
          ...safePlan.writes,
          ...constantWrites,
          ...translationPlan.writes,
          ...dependencyPlan.writes,
          ...publicAssetPlan.writes,
        ].map((write) => write.relativePath.toLowerCase()),
      ),
    });
    const applicationSourcePlan = await planApplicationSourceWrites({
      appPath,
      manifest,
      files: applicationExport.files,
      remoteSourceFingerprints: base.remoteSourceFingerprints,
      sourceFingerprints: base.sourceFingerprints,
      reservedPaths: new Set(
        [
          ...safePlan.writes,
          ...constantWrites,
          ...translationPlan.writes,
          ...dependencyPlan.writes,
          ...publicAssetPlan.writes,
          ...sourceDefinitionPlan.writes,
          ...sourceDefinitionPlan.deletions,
          ...safePlan.deletions,
        ].map((write) => write.relativePath.toLowerCase()),
      ),
    });
    const writes = [
      ...safePlan.writes,
      ...constantWrites,
      ...translationPlan.writes,
      ...dependencyPlan.writes,
      ...publicAssetPlan.writes,
      ...sourceDefinitionPlan.writes,
      ...applicationSourcePlan.writes,
    ];
    const deletions = [
      ...safePlan.deletions,
      ...sourceDefinitionPlan.deletions,
      ...translationPlan.deletions.filter(
        (deletion) =>
          isDefined(baseManifest?.translations) &&
          deletion.universalIdentifier in baseManifest.translations,
      ),
    ];
    const skipped = [...skippedEntities, ...safePlan.skipped];
    const unreconciledUniversalIdentifiers = new Set(
      skipped.map((entry) => entry.universalIdentifier.toLowerCase()),
    );
    const finalWrite = createPullBaseWrite({
      target,
      manifest: reconcilePullBaseManifest({
        manifest: applicationExport.manifest,
        baseManifest: base.manifest,
        unreconciledUniversalIdentifiers,
        protectedIdentifiers,
      }),
      unreconciledUniversalIdentifiers: [...unreconciledUniversalIdentifiers],
      remoteSourceFingerprints: {
        ...sourceDefinitionPlan.fingerprints,
        ...applicationSourcePlan.fingerprints,
      },
      publicAssetFingerprints: {
        ...base.publicAssetFingerprints,
        ...publicAssetPlan.fingerprints,
      },
      dependencyFingerprints: {
        ...base.dependencyFingerprints,
        ...dependencyPlan.fingerprints,
      },
      sourceFingerprints: updateSourceFingerprints({
        sourceFingerprints: {
          ...base.sourceFingerprints,
          ...dependencyPlan.unchangedSourceFingerprints,
          ...publicAssetPlan.unchangedSourceFingerprints,
          ...sourceDefinitionPlan.unchangedSourceFingerprints,
          ...applicationSourcePlan.unchangedSourceFingerprints,
        },
        writes,
        deletions,
      }),
    });

    await assertPullPaths({
      appPath,
      relativePaths: [
        ...writes.map((write) => write.relativePath),
        ...deletions.map((deletion) => deletion.relativePath),
        finalWrite.relativePath,
      ],
    });

    const overwrittenLocalChanges = await getOverwrittenLocalChanges({
      appPath,
      baseManifest,
      writes,
      deletions,
      frontComponentSourcePaths,
      baseEntities,
      localCodeStepFilesByWorkflowPath,
      sourceFingerprints: base.sourceFingerprints,
    });
    const entityLabelByUniversalIdentifier =
      buildManifestEntityLabelByUniversalIdentifier(manifest);

    assertPullSdkExports({ appPath, writes });
    signal?.throwIfAborted();
    await applyPullWrites({ appPath, writes, deletions, finalWrite, signal });

    return {
      success: true,
      data: {
        application: {
          universalIdentifier:
            applicationExport.application.universalIdentifier,
          displayName: applicationExport.application.displayName,
        },
        base: { status: base.status },
        writes: writes.map(
          ({
            content: _content,
            requiredSdkExports: _requiredSdkExports,
            ...write
          }) => write,
        ),
        deletions,
        overwrittenLocalChanges,
        unchangedCount:
          plan.unchanged.length +
          dependencyPlan.unchangedCount +
          publicAssetPlan.unchangedCount +
          sourceDefinitionPlan.unchangedCount +
          applicationSourcePlan.unchangedCount,
        localOnlyRelativePaths: plan.localOnlyRelativePaths,
        unreadableRelativePaths: scannedFiles
          .filter((file) => !file.isReadable)
          .map((file) => file.relativePath),
        skipped: [
          ...skipped,
          ...findUndeclaredLogicFunctionTriggers({
            manifest,
            files: applicationExport.files,
          }),
        ],
        compiledTranslationEntryCountByLocale:
          translationPlan.compiledEntryCountByLocale,
        entityLabelByUniversalIdentifier,
      },
      diagnostics: [],
    };
  } catch (error) {
    return {
      success: false,
      error: {
        code:
          signal?.aborted && Object.is(error, signal.reason)
            ? 'CANCELLED'
            : error instanceof CliError
              ? error.code
              : 'PULL_FAILED',
        message: error instanceof Error ? error.message : String(error),
        ...getToolingErrorContext(error),
        details: {
          outcome: 'unchanged',
          ...(error instanceof CliError ? error.details : {}),
        },
      },
      diagnostics: [],
    };
  }
};
