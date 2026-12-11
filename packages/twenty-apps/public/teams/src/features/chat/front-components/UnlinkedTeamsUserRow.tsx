import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { enqueueSnackbar, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { TeamsIdentity } from 'src/features/chat/front-components/TeamsIdentity';
import {
  TeamsTableCell,
  TeamsTableRow,
} from 'src/features/chat/front-components/TeamsSettingsTable';
import { WorkspaceMemberDropdown } from 'src/features/chat/front-components/WorkspaceMemberDropdown';
import { useSetTeamsUserLink } from 'src/features/chat/front-components/hooks/use-set-teams-user-link';
import { type WorkspaceMemberOption } from 'src/features/chat/front-components/types/workspace-member-option.type';
import { type TeamsUserSearchOption } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';

const StyledMemberCell = styled.div`
  align-items: center;
  display: flex;
  flex: 1;
  gap: ${() => themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledMemberPicker = styled.div`
  flex: 1;
  min-width: 0;
`;

type UnlinkedTeamsUserRowProps = {
  teamsUser: TeamsUserSearchOption;
  gridTemplateColumns: string;
  onLinkSaved: () => void;
};

export const UnlinkedTeamsUserRow = ({
  teamsUser,
  gridTemplateColumns,
  onLinkSaved,
}: UnlinkedTeamsUserRowProps) => {
  const { t } = useTranslate();
  const [selectedMember, setSelectedMember] =
    useState<WorkspaceMemberOption | null>(null);
  const { setTeamsUserLink, isSubmitting } = useSetTeamsUserLink();

  const displayedName = isNonEmptyString(teamsUser.displayName)
    ? teamsUser.displayName
    : teamsUser.teamsUserAadObjectId;

  const handleLink = async () => {
    if (!isDefined(selectedMember)) {
      return;
    }

    const result = await setTeamsUserLink({
      workspaceMemberId: selectedMember.id,
      teamsUserAadObjectId: teamsUser.teamsUserAadObjectId,
      name: teamsUser.displayName,
      email: teamsUser.email,
    });

    enqueueSnackbar({
      message: isNonEmptyString(result.error) ? result.error : result.message,
      variant: result.success ? 'success' : 'error',
    });

    if (result.success) {
      setSelectedMember(null);
      onLinkSaved();
    }
  };

  return (
    <TeamsTableRow gridTemplateColumns={gridTemplateColumns}>
      <TeamsTableCell>
        <TeamsIdentity
          name={displayedName}
          email={teamsUser.email}
          colorSeed={teamsUser.teamsUserAadObjectId}
        />
      </TeamsTableCell>
      <TeamsTableCell>
        <StyledMemberCell>
          <StyledMemberPicker>
            <WorkspaceMemberDropdown
              selectedMember={selectedMember}
              onSelect={setSelectedMember}
              disabled={isSubmitting}
            />
          </StyledMemberPicker>
          <Button
            type="button"
            size="sm"
            variant="outline"
            color="accent"
            disabled={!isDefined(selectedMember) || isSubmitting}
            loading={isSubmitting}
            onClick={handleLink}
          >
            {t('Link')}
          </Button>
        </StyledMemberCell>
      </TeamsTableCell>
    </TeamsTableRow>
  );
};
