import { v5 } from 'uuid';

export const buildInboxThreadRuleUniversalIdentifier = ({
  roleUniversalIdentifier,
  seed,
  kind,
}: {
  roleUniversalIdentifier: string;
  seed: string;
  kind: 'rule' | 'group' | 'predicate';
}): string => v5(`agentChatThread:${seed}:${kind}`, roleUniversalIdentifier);
