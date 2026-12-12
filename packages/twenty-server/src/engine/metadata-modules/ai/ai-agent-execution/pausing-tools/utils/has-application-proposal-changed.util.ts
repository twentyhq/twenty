import isEqual from 'lodash.isequal';
import { type ApplicationProposal } from 'twenty-shared/ai';
import { removeUndefinedFields } from 'twenty-shared/utils';

// The URLs depend on who reads them, not on what the person approves
const toComparableProposal = ({
  logoUrl: _logoUrl,
  settingsUrl: _settingsUrl,
  ...application
}: ApplicationProposal) =>
  application.action === 'updateVariable'
    ? removeUndefinedFields(application.variable)
    : removeUndefinedFields(application);

export const hasApplicationProposalChanged = ({
  approved,
  latest,
}: {
  approved: ApplicationProposal;
  latest: ApplicationProposal;
}): boolean =>
  !isEqual(toComparableProposal(approved), toComparableProposal(latest));
