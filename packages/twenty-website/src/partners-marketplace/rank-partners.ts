import { completenessScore } from './completeness-score';
import { isGhost } from './is-ghost-partner';
import { type RankedMarketplacePartner } from './marketplace-partner';

export const rankPartners = (
  partners: readonly RankedMarketplacePartner[],
): RankedMarketplacePartner[] =>
  partners
    .filter((partner) => !isGhost(partner))
    .slice()
    .sort(
      (left, right) =>
        right.directoryPriority - left.directoryPriority ||
        completenessScore(right) - completenessScore(left) ||
        left.rotationKey.localeCompare(right.rotationKey),
    );
