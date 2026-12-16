import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { useConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/hooks/useConditionalAvailabilityCurrentUserContext';
import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import {
  type ConditionalEvaluationNode,
  evaluateConditionalEvaluationNode,
} from 'twenty-shared/conditional-evaluation';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const company = getMockObjectMetadataItemOrThrow('company');
const person = getMockObjectMetadataItemOrThrow('person');

const buildObjectPermissionRule = ({
  path,
  objectUniversalIdentifier,
}: {
  path: string;
  objectUniversalIdentifier: string;
}): ConditionalEvaluationNode => ({
  type: 'FUNCTION_CALL',
  functionName: 'includes',
  arguments: [
    { type: 'VARIABLE', path },
    { type: 'LITERAL', value: objectUniversalIdentifier },
  ],
});

describe('useConditionalAvailabilityCurrentUserContext', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('should let a rule depend on the objects the current role can read and update', () => {
    const store = createStore();

    setTestObjectMetadataItemsInMetadataStore(
      store,
      getTestEnrichedObjectMetadataItemsMock(),
    );
    store.set(currentUserWorkspaceState.atom, {
      permissionFlags: [],
      twoFactorAuthenticationMethodSummary: [],
      objectRecordsPermissions: [
        {
          objectMetadataId: company.id,
          canCreateAllRecords: false,
          canReadAllRecords: true,
          canUpdateAllRecords: false,
          canSoftDeleteAllRecords: false,
          canDestroyAllRecords: false,
          unreadableFields: [],
          uneditableFields: [],
        },
        {
          objectMetadataId: person.id,
          canCreateAllRecords: true,
          canReadAllRecords: true,
          canUpdateAllRecords: true,
          canSoftDeleteAllRecords: true,
          canDestroyAllRecords: true,
          unreadableFields: [],
          uneditableFields: [],
        },
      ],
      isImpersonating: false,
    });

    const { result } = renderHook(
      () => useConditionalAvailabilityCurrentUserContext(),
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <JotaiProvider store={store}>{children}</JotaiProvider>
        ),
      },
    );

    const isRuleMatching = (node: ConditionalEvaluationNode) =>
      evaluateConditionalEvaluationNode({ node, context: result.current });

    const canReadCompanies = buildObjectPermissionRule({
      path: 'currentRole.readableObjectUniversalIdentifiers',
      objectUniversalIdentifier: company.universalIdentifier,
    });
    const canUpdateCompanies = buildObjectPermissionRule({
      path: 'currentRole.updatableObjectUniversalIdentifiers',
      objectUniversalIdentifier: company.universalIdentifier,
    });
    const canUpdatePeople = buildObjectPermissionRule({
      path: 'currentRole.updatableObjectUniversalIdentifiers',
      objectUniversalIdentifier: person.universalIdentifier,
    });

    expect(isRuleMatching(canReadCompanies)).toBe(true);
    expect(isRuleMatching(canUpdateCompanies)).toBe(false);
    expect(isRuleMatching(canUpdatePeople)).toBe(true);
  });
});
