import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type CommonResponseBody } from 'test/integration/metadata/types/common-response-body.type';
import { type PerformMetadataQueryParams } from 'test/integration/metadata/types/perform-metadata-query.type';
import { warnIfErrorButNotExpectedToFail } from 'test/integration/metadata/utils/warn-if-error-but-not-expected-to-fail.util';
import { warnIfNoErrorButExpectedToFail } from 'test/integration/metadata/utils/warn-if-no-error-but-expected-to-fail.util';

type MemberSuspensionMutationName =
  | 'suspendWorkspaceMember'
  | 'reactivateWorkspaceMember';

type MemberSuspensionResult = { id: string; suspendedAt: string | null };

const changeMemberSuspension =
  <TMutationName extends MemberSuspensionMutationName>(
    mutationName: TMutationName,
  ) =>
  async ({
    input: { workspaceMemberId },
    expectToFail = false,
    token,
  }: PerformMetadataQueryParams<{
    workspaceMemberId: string;
  }>): CommonResponseBody<Record<TMutationName, MemberSuspensionResult>> => {
    const response = await makeMetadataApiRequest(
      {
        query: gql`
          mutation ChangeMemberSuspension($workspaceMemberId: UUID!) {
            ${mutationName}(workspaceMemberId: $workspaceMemberId) {
              id
              suspendedAt
            }
          }
        `,
        variables: { workspaceMemberId },
      },
      token,
    );

    if (expectToFail === true) {
      warnIfNoErrorButExpectedToFail({
        response,
        errorMessage: `${mutationName} should have failed but did not`,
      });
    }

    if (expectToFail === false) {
      warnIfErrorButNotExpectedToFail({
        response,
        errorMessage: `${mutationName} has failed but should not`,
      });
    }

    return { data: response.body.data, errors: response.body.errors };
  };

export const suspendWorkspaceMember = changeMemberSuspension(
  'suspendWorkspaceMember',
);

export const reactivateWorkspaceMember = changeMemberSuspension(
  'reactivateWorkspaceMember',
);
