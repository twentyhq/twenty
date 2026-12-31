import { posix } from 'node:path';

import { isDefined } from 'twenty-shared/utils';

import { type PullEntity } from '@/app/pull/build-pull-entities';
import { type ApplicationIdentifierSource } from '@/app/pull/resolve-application-identifier-source';
import {
  extractWorkflowCodeStepFiles,
  type IsCodeStepPathAvailable,
  type WorkflowCodeStepFile,
} from '@/app/pull/extract-workflow-code-step-files';
import {
  type DerivedUniversalIdentifierResolution,
  writeDefineFile,
} from '@/app/pull/write-define-file';

export type PullDerivedUniversalIdentifiers = Omit<
  DerivedUniversalIdentifierResolution,
  'applicationIdentifierImport'
> & { applicationIdentifierSource: ApplicationIdentifierSource };

const getImportPath = ({
  relativePath,
  importedRelativePath,
}: {
  relativePath: string;
  importedRelativePath: string;
}): string => {
  const importPath = posix.relative(
    posix.dirname(relativePath),
    importedRelativePath.replace(/\.tsx?$/, ''),
  );

  return importPath.startsWith('.') ? importPath : `./${importPath}`;
};

const resolveDerivedUniversalIdentifiers = ({
  entityKind,
  relativePath,
  derivedUniversalIdentifiers,
}: {
  entityKind: PullEntity['kind'];
  relativePath: string;
  derivedUniversalIdentifiers?: PullDerivedUniversalIdentifiers;
}): DerivedUniversalIdentifierResolution | undefined => {
  if (!isDefined(derivedUniversalIdentifiers)) {
    return undefined;
  }

  const { applicationIdentifierSource, ...resolution } =
    derivedUniversalIdentifiers;

  if (
    entityKind === 'application' &&
    applicationIdentifierSource.kind === 'application-definition'
  ) {
    return undefined;
  }

  return {
    ...resolution,
    applicationIdentifierImport:
      applicationIdentifierSource.kind === 'workspace-application'
        ? applicationIdentifierSource
        : {
            kind: applicationIdentifierSource.kind,
            path: getImportPath({
              relativePath,
              importedRelativePath: applicationIdentifierSource.relativePath,
            }),
          },
  };
};

export const writePullEntityFile = ({
  entity,
  relativePath,
  isCodeStepPathAvailable,
  localCodeStepPathByStepIdentifier,
  derivedUniversalIdentifiers,
}: {
  entity: Pick<PullEntity, 'kind' | 'definer' | 'config' | 'enumBindings'>;
  relativePath: string;
  isCodeStepPathAvailable?: IsCodeStepPathAvailable;
  localCodeStepPathByStepIdentifier?: ReadonlyMap<string, string>;
  derivedUniversalIdentifiers?: PullDerivedUniversalIdentifiers;
}): {
  content: string;
  requiredSdkExports: string[];
  codeStepFiles: WorkflowCodeStepFile[];
} => {
  const derivedUniversalIdentifierResolution =
    resolveDerivedUniversalIdentifiers({
      entityKind: entity.kind,
      relativePath,
      derivedUniversalIdentifiers,
    });

  if (entity.kind !== 'workflow') {
    return {
      ...writeDefineFile({
        definer: entity.definer,
        config: entity.config,
        enumBindings: entity.enumBindings,
        derivedUniversalIdentifiers: derivedUniversalIdentifierResolution,
      }),
      codeStepFiles: [],
    };
  }

  const { config, importStatements, codeStepFiles } =
    extractWorkflowCodeStepFiles({
      config: entity.config,
      workflowRelativePath: relativePath,
      isCodeStepPathAvailable,
      localCodeStepPathByStepIdentifier,
    });

  return {
    ...writeDefineFile({
      definer: entity.definer,
      config,
      enumBindings: entity.enumBindings,
      importStatements,
      derivedUniversalIdentifiers: derivedUniversalIdentifierResolution,
    }),
    codeStepFiles,
  };
};
