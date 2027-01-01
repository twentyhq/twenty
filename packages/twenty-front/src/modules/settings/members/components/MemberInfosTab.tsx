import { styled } from '@linaria/react';
import { useState } from 'react';

import { MemberEmailField } from '@/settings/members/components/MemberEmailField';
import { MemberNameFields } from '@/settings/members/components/MemberNameFields';
import { MemberSuspensionSection } from '@/settings/members/components/MemberSuspensionSection';
import { MemberTwoFactorAuthenticationRecoverySection } from '@/settings/members/components/MemberTwoFactorAuthenticationRecoverySection';
import { WorkspaceMemberPictureUploader } from '@/settings/workspace-member/components/WorkspaceMemberPictureUploader';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type MemberInfosTabProps = {
  member: WorkspaceMember;
  onNameChange: (firstName: string, lastName: string) => void;
  onImpersonate?: () => void;
  onDelete: () => void;
  twoFactorAuthenticationRecoveryUserId?: string;
  isSuspended?: boolean;
};

const StyledNameRow = styled.div`
  display: grid;
  gap: ${themeCssVariables.spacing[3]};
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
`;

const StyledActionRow = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

export const MemberInfosTab = ({
  member,
  onNameChange,
  onImpersonate,
  onDelete,
  twoFactorAuthenticationRecoveryUserId,
  isSuspended,
}: MemberInfosTabProps) => {
  const { t } = useLingui();
  const [firstName, setFirstName] = useState(member.name.firstName);
  const [lastName, setLastName] = useState(member.name.lastName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    member.avatarUrl || null,
  );

  return (
    <>
      <Section.Root>
        <Section.Header title={t`Picture`} />
        <WorkspaceMemberPictureUploader
          workspaceMemberId={member.id}
          avatarUrl={avatarUrl}
          onAvatarUpdated={setAvatarUrl}
        />
      </Section.Root>

      <Section.Root>
        <Section.Header
          title={t`Name`}
          description={t`As it will be displayed in the workspace`}
        />
        <StyledNameRow>
          <MemberNameFields
            memberId={member.id}
            firstName={firstName}
            lastName={lastName}
            onChange={(field, value) => {
              if (field === 'firstName') {
                setFirstName(value);
                onNameChange(value, lastName);
              } else {
                setLastName(value);
                onNameChange(firstName, value);
              }
            }}
          />
        </StyledNameRow>
      </Section.Root>

      <Section.Root>
        <Section.Header
          title={t`Email`}
          description={t`The email associated to this account`}
        />
        <MemberEmailField email={member.userEmail} />
      </Section.Root>

      {isDefined(twoFactorAuthenticationRecoveryUserId) && (
        <MemberTwoFactorAuthenticationRecoverySection
          key={twoFactorAuthenticationRecoveryUserId}
          userId={twoFactorAuthenticationRecoveryUserId}
          memberName={`${firstName} ${lastName}`.trim()}
        />
      )}

      {isDefined(isSuspended) && (
        <MemberSuspensionSection
          workspaceMemberId={member.id}
          memberName={`${firstName} ${lastName}`.trim()}
          isSuspended={isSuspended}
        />
      )}

      <Section.Root>
        <Section.Header
          title={t`Admin`}
          description={t`Perform administrative actions or permanently delete this user`}
        />
        <StyledActionRow>
          {onImpersonate && (
            <Button
              size="sm"
              onClick={onImpersonate}
              variant="outline"
            >{t`Impersonate`}</Button>
          )}
          <Button
            size="sm"
            onClick={onDelete}
            variant="outline"
            color="danger"
          >{t`Delete account`}</Button>
        </StyledActionRow>
      </Section.Root>
    </>
  );
};
