import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { formatCompactRelativeTime } from '@/localization/utils/formatCompactRelativeTime';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
import { StyledHeaderIdentifierLabel } from '@/ui/layout/page/components/StyledHeaderIdentifierLabel';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { beautifyExactDateTime } from '~/utils/date-utils';

const StyledCreatedAt = styled(StyledHeaderIdentifierLabel)`
  cursor: pointer;
`;

type RecordIdentifierBarCreatedAtProps = {
  objectRecordId: string;
};

export const RecordIdentifierBarCreatedAt = ({
  objectRecordId,
}: RecordIdentifierBarCreatedAtProps) => {
  const recordCreatedAt = useAtomFamilySelectorValue(
    recordStoreFamilySelector,
    { recordId: objectRecordId, fieldName: 'createdAt' },
  );
  const { localeCatalog } = useAtomStateValue(dateLocaleState);
  const instanceId = useId().replace(/:/g, '');

  if (!isNonEmptyString(recordCreatedAt)) {
    return null;
  }

  const createdAtElementId = `record-identifier-bar-created-at-${instanceId}`;

  return (
    <Tooltip
      delay={TooltipDelay.mediumDelay}
      content={beautifyExactDateTime(recordCreatedAt)}
      side="left"
    >
      <StyledCreatedAt id={createdAtElementId}>
        {formatCompactRelativeTime({
          isoDate: recordCreatedAt,
          locale: localeCatalog.code,
        })}
      </StyledCreatedAt>
    </Tooltip>
  );
};
