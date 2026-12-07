import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { RecordChip } from '@/object-record/components/RecordChip';
import { UpsertRecordsInStoreEffect } from '@/object-record/record-store/components/UpsertRecordsInStoreEffect';
import { useGenerateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/hooks/useGenerateDepthRecordGqlFieldsFromObject';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';

const StyledRecordRow = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledMissingRecord = styled.span`
  color: ${themeCssVariables.font.color.danger};
`;

type AiChatToolCallApprovalRecordProps = {
  objectNameSingular: string;
  recordId: string;
  label?: string;
};

export const AiChatToolCallApprovalRecord = ({
  objectNameSingular,
  recordId,
  label,
}: AiChatToolCallApprovalRecordProps) => {
  const { t } = useLingui();
  const { recordGqlFields } = useGenerateDepthRecordGqlFieldsFromObject({
    objectNameSingular,
    depth: 0,
  });
  const { record, loading, error } = useFindOneRecord({
    objectNameSingular,
    objectRecordId: recordId,
    recordGqlFields,
  });

  if (loading) {
    return null;
  }

  return (
    <StyledRecordRow>
      {label}
      {isDefined(record) ? (
        <>
          <UpsertRecordsInStoreEffect records={[record]} />
          <RecordChip objectNameSingular={objectNameSingular} record={record} />
        </>
      ) : (
        <StyledMissingRecord>
          {isDefined(error)
            ? t`This record could not be loaded.`
            : t`This record no longer exists or you cannot see it.`}
        </StyledMissingRecord>
      )}
    </StyledRecordRow>
  );
};
