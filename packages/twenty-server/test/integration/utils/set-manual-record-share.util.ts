import { RecordShareRowCause } from 'twenty-shared/types';

import { type RecordShareRepository } from 'src/engine/permissions/internal/record-permission-repository/repositories/record-share.repository';
import { type RecordShareInput } from 'src/engine/permissions/internal/record-share/types/record-share-input.type';
import { buildRecordShareLockKey } from 'src/engine/permissions/internal/record-share/utils/build-record-share-lock-key.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

export const setManualRecordShare = ({
  workspaceId,
  share,
  enabled,
}: {
  workspaceId: string;
  share: Omit<RecordShareInput, 'rowCause'>;
  enabled: boolean;
}): Promise<void> => {
  const manager = getAppProviderByClassName<WorkspaceOrmManager>(
    'WorkspaceOrmManager',
  );
  const recordShareRepository =
    getAppProviderByClassName<RecordShareRepository>('RecordShareRepository');
  return manager.executeInWorkspaceContext(
    () =>
      manager.runInWorkspaceTransaction(async (transactionScope) => {
        await transactionScope.executeRawQuery(
          'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [
            buildRecordShareLockKey({
              workspaceId,
              ...share,
            }),
          ],
        );
        await recordShareRepository.deleteRecordShares({
          workspaceId,
          transactionScope,
          criteria: {
            objectMetadataId: share.objectMetadataId,
            recordIds: [share.recordId],
            principalId: share.principalId,
            principalType: share.principalType,
            rowCause: RecordShareRowCause.MANUAL,
          },
        });

        if (enabled) {
          await recordShareRepository.insertRecordShares({
            workspaceId,
            transactionScope,
            recordShares: [{ ...share, rowCause: RecordShareRowCause.MANUAL }],
            shouldIgnoreConflicts: false,
          });
        }
      }),
    buildSystemAuthContext(workspaceId),
  );
};
