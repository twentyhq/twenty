import { type TwentyCallWithParticipants } from 'src/logic-functions/types/twenty-call-with-participants.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';

export const getTwentyCallSpeakerNames = ({
  direction,
  callParticipants,
}: Pick<TwentyCallWithParticipants, 'direction' | 'callParticipants'>): {
  externalName: string | null;
  teammateName: string | null;
} => {
  const participants = callParticipants?.edges.map(({ node }) => node) ?? [];
  const externalRole = direction === 'INBOUND' ? 'FROM' : 'TO';
  const external = participants.find(({ role }) => role === externalRole);
  const teammate = participants.find(({ role }) => role !== externalRole);
  const personName = external?.person?.name;

  return {
    externalName:
      buildFullName([
        personName?.firstName ?? null,
        personName?.lastName ?? null,
      ]) ??
      external?.displayName ??
      null,
    teammateName: teammate?.displayName ?? null,
  };
};
