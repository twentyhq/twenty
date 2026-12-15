import styled from '@emotion/styled';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { enqueueSnackbar, useTranslate } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-sdk/utils';
import { Section } from 'twenty-ui/components';
import { Button, Field, Input } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { TeamsUserDropdown } from 'src/features/chat/front-components/TeamsUserDropdown';
import { WorkspaceMemberDropdown } from 'src/features/chat/front-components/WorkspaceMemberDropdown';
import { useSetTeamsUserLink } from 'src/features/chat/front-components/hooks/use-set-teams-user-link';
import { type WorkspaceMemberOption } from 'src/features/chat/front-components/types/workspace-member-option.type';
import { type TeamsUserSearchOption } from 'src/features/chat/logic-functions/types/teams-user-search-option.type';

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[4]};
`;

type TeamsUserLinkFormProps = {
  onLinkSaved: () => void;
};

export const TeamsUserLinkForm = ({ onLinkSaved }: TeamsUserLinkFormProps) => {
  const { t } = useTranslate();
  const [selectedMember, setSelectedMember] =
    useState<WorkspaceMemberOption | null>(null);
  const [selectedUser, setSelectedUser] =
    useState<TeamsUserSearchOption | null>(null);
  const [name, setName] = useState('');

  const { setTeamsUserLink, isSubmitting } = useSetTeamsUserLink();

  const canSubmit =
    isDefined(selectedMember) && isDefined(selectedUser) && !isSubmitting;

  const handleSubmit = async () => {
    if (!isDefined(selectedMember) || !isDefined(selectedUser)) {
      return;
    }

    const result = await setTeamsUserLink({
      workspaceMemberId: selectedMember.id,
      teamsUserAadObjectId: selectedUser.teamsUserAadObjectId,
      name: isNonEmptyString(name.trim())
        ? name.trim()
        : selectedUser.displayName,
      email: selectedUser.email,
    });

    enqueueSnackbar({
      message: isNonEmptyString(result.error) ? result.error : result.message,
      variant: result.success ? 'success' : 'error',
    });

    if (result.success) {
      setSelectedMember(null);
      setSelectedUser(null);
      setName('');
      onLinkSaved();
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t('Link a Teams user')}
        description={t(
          "Pick a workspace member and the Teams account whose messages should act with that member's permissions. The link is set by you and active immediately.",
        )}
      />
      <StyledForm
        onSubmit={(event) => {
          event.preventDefault();

          if (canSubmit) {
            void handleSubmit();
          }
        }}
      >
        <Field.Root>
          <Field.Label>{t('Workspace member')}</Field.Label>
          <WorkspaceMemberDropdown
            selectedMember={selectedMember}
            onSelect={setSelectedMember}
            disabled={isSubmitting}
          />
        </Field.Root>
        <Field.Root>
          <Field.Label>{t('Teams user')}</Field.Label>
          <TeamsUserDropdown
            selectedTeamsUser={selectedUser}
            onSelect={(teamsUser) => {
              setName('');
              setSelectedUser(teamsUser);
            }}
            disabled={isSubmitting}
          />
          {isNonEmptyString(selectedUser?.email) && (
            <Field.Description>{selectedUser.email}</Field.Description>
          )}
        </Field.Root>
        <Field.Root>
          <Field.Label>{t('Display name (optional)')}</Field.Label>
          <Input
            value={name}
            onValueChange={setName}
            placeholder={selectedUser?.displayName ?? t('Ada Lovelace')}
            disabled={isSubmitting}
          />
          <Field.Description>
            {t('Saving sets a manual link that is active immediately.')}
          </Field.Description>
        </Field.Root>
        <div>
          <Button
            type="submit"
            variant="solid"
            color="accent"
            size="sm"
            disabled={!canSubmit}
            loading={isSubmitting}
          >
            {t('Save link')}
          </Button>
        </div>
      </StyledForm>
    </Section.Root>
  );
};
