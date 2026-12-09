/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

export const recordSharingTargetFields = {
  objectNameSingular: z
    .string()
    .describe(
      'Singular name of the object the record belongs to (e.g. "company", "opportunity")',
    ),
  recordId: z.uuid().describe('Id of the record'),
};

export const recordSharingPrincipalFields = {
  workspaceMemberId: z
    .uuid()
    .nullish()
    .describe(
      'Id of the workspace member. Set either workspaceMemberId or roleId, not both.',
    ),
  roleId: z
    .uuid()
    .nullish()
    .describe(
      'Id of the role, standing for every member holding it. Set either workspaceMemberId or roleId, not both.',
    ),
};

export const hasExactlyOnePrincipal = ({
  workspaceMemberId,
  roleId,
}: {
  workspaceMemberId?: string | null;
  roleId?: string | null;
}) => isDefined(workspaceMemberId) !== isDefined(roleId);

export const EXACTLY_ONE_PRINCIPAL_MESSAGE =
  'Set exactly one of workspaceMemberId or roleId';
