import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { getAlloCallExternalParty } from 'src/logic-functions/utils/get-allo-call-external-party.util';

export const getAlloCallExternalPartyName = ({
  call,
  personName,
}: {
  call: Pick<
    AlloCallCompletedEvent,
    'type' | 'fromNumber' | 'fromName' | 'toNumber' | 'toName'
  >;
  personName: string | null;
}): string | null => {
  const externalParty = getAlloCallExternalParty(call);

  return personName ?? externalParty.name ?? externalParty.number;
};
