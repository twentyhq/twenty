import { ToolPartialResultError } from 'src/engine/core-modules/tool-provider/exceptions/tool-partial-result.error';
import { buildToolExecutionFailure } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';

describe('buildToolExecutionFailure', () => {
  it('should report a crash and return its message', () => {
    expect(
      buildToolExecutionFailure({
        error: new TypeError(
          "Cannot read properties of undefined (reading 'id')",
        ),
        toolName: 'find_people',
      }),
    ).toEqual({
      output: {
        success: false,
        message: 'Failed to execute find_people',
        error: "Cannot read properties of undefined (reading 'id')",
      },
      shouldCapture: true,
    });
  });

  it('should return validation errors without reporting them', () => {
    const error = new WorkspaceMigrationBuilderException({
      status: 'fail',
      report: {
        view: [
          {
            errors: [{ code: 'INVALID_NAME', message: 'Name is required' }],
            flatEntityMinimalInformation: { name: 'All people' },
          },
        ],
      },
    } as never);

    expect(
      buildToolExecutionFailure({ error, toolName: 'create_view' }),
    ).toEqual({
      output: {
        success: false,
        message: 'Failed to execute create_view',
        error: 'Validation errors:\n[view] Name is required (All people)',
      },
      shouldCapture: false,
    });
  });

  it('should report a thrown value that is not an Error', () => {
    expect(
      buildToolExecutionFailure({ error: 'boom', toolName: 'find_people' }),
    ).toEqual({
      output: {
        success: false,
        message: 'Failed to execute find_people',
        error: 'boom',
      },
      shouldCapture: true,
    });
  });

  it('should keep the partial result of a batch and format its failure', () => {
    const failure = new WorkspaceMigrationBuilderException({
      status: 'fail',
      report: {
        ...EMPTY_ORCHESTRATOR_FAILURE_REPORT(),
        objectMetadata: [
          {
            type: 'create',
            metadataName: 'objectMetadata',
            errors: [{ code: 'INVALID_INPUT', message: 'Name is taken' }],
            flatEntityMinimalInformation: { nameSingular: 'deal' },
          },
        ],
      },
    });

    const { output, shouldCapture } = buildToolExecutionFailure({
      error: new ToolPartialResultError({
        partialOutput: {
          message: 'Created 1 of 2 object(s); "deal" failed.',
          result: { objects: [{ id: 'object-id' }] },
        },
        failure,
      }),
      toolName: 'create_objects',
    });

    expect(output).toEqual({
      success: false,
      message: 'Created 1 of 2 object(s); "deal" failed.',
      error: expect.stringContaining('Name is taken'),
      result: { objects: [{ id: 'object-id' }] },
    });
    expect(shouldCapture).toBe(false);
  });
});
