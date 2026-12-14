/* @license Enterprise */

export const RELATED_RECORD_PATH_TOOL_DESCRIPTION = `A related-record path extends row-level access along relations: a member who can read a record of the path's object also reaches the records its fields point to (up to three hops, e.g. opportunityTeamMember.opportunity). Paths apply to every role of the workspace, not to one role.
An inherent path also feeds the background recompute of record access, so a change takes effect once list_roles reports accessGroupPropagation.isInProgress false.`;
