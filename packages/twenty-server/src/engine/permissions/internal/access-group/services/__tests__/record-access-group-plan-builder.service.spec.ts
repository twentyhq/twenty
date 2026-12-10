import { type RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';
import { RecordAccessGroupPlanBuilderService } from 'src/engine/permissions/internal/access-group/services/record-access-group-plan-builder.service';
import { type RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';

describe('RecordAccessGroupPlanBuilderService', () => {
  it('should only plan the propagation when an update cannot change the access groups of the written records', async () => {
    const findRelatedRecordsAfterRecordUpdated = jest
      .fn()
      .mockResolvedValue([
        { objectMetadataId: 'message-object-id', recordIds: ['message-id'] },
      ]);
    const recordAccessGroupPlanBuilderService =
      new RecordAccessGroupPlanBuilderService(
        {
          isObjectRestrictedByRecordAccessGroups: jest
            .fn()
            .mockResolvedValue(true),
          isRecordUpdateAffectingOwnAccessGroups: jest
            .fn()
            .mockResolvedValue(false),
        } as unknown as RecordAccessGroupComputationService,
        {
          findRelatedRecordsAfterRecordUpdated,
        } as unknown as RecordAccessGroupPropagationService,
      );

    const steps =
      await recordAccessGroupPlanBuilderService.buildPlanAfterRecordUpdated({
        workspaceId: 'workspace-id',
        objectMetadataId: 'thread-object-id',
        writtenRecordIds: ['thread-id'],
        isRecomputingWrittenRecords: true,
        recordsBefore: [],
        updatedColumnNames: ['lastActivityAt'],
        transactionScope: {
          workspaceId: 'workspace-id',
          executeRawQuery: jest.fn(),
        },
      });

    expect(steps).toEqual([
      expect.objectContaining({
        objectMetadataId: 'message-object-id',
        recordIds: ['message-id'],
      }),
    ]);
    expect(findRelatedRecordsAfterRecordUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        writtenRecordIds: ['thread-id'],
        changedRecordIds: [],
        updatedColumnNames: ['lastActivityAt'],
      }),
    );
  });
});
