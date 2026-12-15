import {
  type FieldInputTranspilationResult,
  type SuccessfulFieldInputTranspilation,
} from 'src/engine/metadata-modules/flat-field-metadata/types/field-input-transpilation-result.type';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';

type FieldInputTranspilationReportType = 'create' | 'update';

type ThrowOnFieldInputTranspilationsErrorOptions = {
  errorLabel: string;
  type?:
    | FieldInputTranspilationReportType
    | ((resultIndex: number) => FieldInputTranspilationReportType);
};

// This could be improved by still running the build and validate with available valid inputs
type ThrowOnFieldInputTranspilationsErrorArgs = <T>(
  inputTranspilationResults: FieldInputTranspilationResult<T>[],
  options: ThrowOnFieldInputTranspilationsErrorOptions,
) => asserts inputTranspilationResults is SuccessfulFieldInputTranspilation<T>[];
export const throwOnFieldInputTranspilationsError: ThrowOnFieldInputTranspilationsErrorArgs =
  <T>(
    inputTranspilationResults: FieldInputTranspilationResult<T>[],
    {
      errorLabel,
      type = 'create',
    }: ThrowOnFieldInputTranspilationsErrorOptions,
  ) => {
    const reportEntries = (['create', 'update'] as const)
      .map((reportType) => ({
        type: reportType,
        errors: inputTranspilationResults.flatMap(
          (transpilationResult, resultIndex) =>
            transpilationResult.status === 'fail' &&
            (typeof type === 'function' ? type(resultIndex) : type) ===
              reportType
              ? transpilationResult.errors
              : [],
        ),
      }))
      .filter(({ errors }) => errors.length > 0);

    if (reportEntries.length > 0) {
      // We should create a dedicated exceptions instead of hacking through the WorkspaceMigrationBuilderException
      throw new WorkspaceMigrationBuilderException(
        {
          report: {
            ...EMPTY_ORCHESTRATOR_FAILURE_REPORT(),
            fieldMetadata: reportEntries.map(({ type, errors }) => ({
              errors,
              type,
              metadataName: 'fieldMetadata',
              flatEntityMinimalInformation: {
                id: '',
              },
            })),
          },
          status: 'fail',
        },
        errorLabel,
      );
    }
  };
