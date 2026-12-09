import { UnipileLinkedIn } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const endorseUnipileMemberSkill = async ({
  accountId,
  memberId,
  skillId,
}: {
  accountId: string;
  memberId: string;
  skillId: string;
}): Promise<void> => {
  await requestUnipile(
    'endorse skill',
    () =>
      new UnipileLinkedIn().endorseClassicMemberSkill({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, member_id: memberId },
        body: { skill_id: skillId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
