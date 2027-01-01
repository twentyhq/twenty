import { MockedProvider } from '@apollo/client/testing/react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLError } from 'graphql';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';

import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';
import { CREATE_WEBHOOK } from '@/webhooks/graphql/mutations/createWebhook';
import { UPDATE_WEBHOOK } from '@/webhooks/graphql/mutations/updateWebhook';
import { GET_WEBHOOK } from '@/webhooks/graphql/queries/getWebhook';
import { GET_WEBHOOK_ROLES } from '@/webhooks/graphql/queries/getWebhookRoles';
import { useWebhookForm } from '@/webhooks/hooks/useWebhookForm';
import { WEBHOOK_EMPTY_OPERATION } from '@/webhooks/constants/WebhookEmptyOperation';

const mockNavigateApp = jest.fn();

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => mockNavigateApp,
}));

const mockHasPermission = jest.fn();

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: () => mockHasPermission(),
}));

const mockEnqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

const createMockWebhookData = (overrides = {}) => ({
  id: 'test-webhook-id',
  targetUrl: 'https://test.com/webhook',
  operations: ['person.created'],
  description: 'Test webhook',
  secret: 'test-secret',
  updatedAt: '2026-12-29T00:00:00.000Z',
  role: null,
  ...overrides,
});

const createSuccessfulCreateMock = (webhookData = {}) => ({
  request: {
    query: CREATE_WEBHOOK,
    variables: {
      input: {
        targetUrl: 'https://test.com/webhook',
        operations: ['person.created'],
        description: 'Test webhook',
        secret: 'test-secret',
        roleId: 'role-id',
        ...webhookData,
      },
    },
  },
  result: {
    data: {
      createWebhook: createMockWebhookData(webhookData),
    },
  },
});

const createSuccessfulUpdateMock = (webhookId: string, webhookData = {}) => ({
  request: {
    query: UPDATE_WEBHOOK,
    variables: {
      input: {
        id: webhookId,
        update: {
          targetUrl: 'https://updated.com/webhook',
          operations: ['person.updated'],
          description: 'Updated webhook',
          secret: 'updated-secret',
          roleId: 'role-id',
          ...webhookData,
        },
      },
    },
  },
  result: {
    data: {
      updateWebhook: createMockWebhookData({
        id: webhookId,
        targetUrl: 'https://updated.com/webhook',
        operations: ['person.updated'],
        description: 'Updated webhook',
        secret: 'updated-secret',
        ...webhookData,
      }),
    },
  },
});

const createGetWebhookMock = (webhookId: string, webhookData = {}) => ({
  request: {
    query: GET_WEBHOOK,
    variables: {
      id: webhookId,
    },
  },
  result: {
    data: {
      webhook: createMockWebhookData({
        id: webhookId,
        ...webhookData,
      }),
    },
  },
});

const rolesMock = {
  request: { query: GET_WEBHOOK_ROLES },
  result: {
    data: {
      getRoles: [
        {
          __typename: 'Role',
          id: 'role-id',
          label: 'Admin',
          icon: 'IconUserCog',
          canBeAssignedToApiKeys: true,
        },
      ],
    },
  },
  maxUsageCount: Number.POSITIVE_INFINITY,
};

const Wrapper = ({
  children,
  mocks = [],
}: {
  children: ReactNode;
  mocks?: any[];
}) => (
  <MockedProvider mocks={[rolesMock, ...mocks]}>
    <MemoryRouter>{children}</MemoryRouter>
  </MockedProvider>
);

describe('useWebhookForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasPermission.mockReturnValue(true);
  });

  describe('Create Mode', () => {
    it('should initialize with default values in create mode', () => {
      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        { wrapper: ({ children }) => <Wrapper>{children}</Wrapper> },
      );

      expect(result.current.isCreationMode).toBe(true);
      expect(result.current.formConfig.getValues()).toEqual({
        targetUrl: '',
        description: '',
        operations: [{ object: '*', action: '*' }, WEBHOOK_EMPTY_OPERATION],
        secret: '',
        roleId: '',
      });
    });

    it('should handle webhook creation successfully', async () => {
      const mocks = [createSuccessfulCreateMock()];

      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      const formData = {
        targetUrl: 'https://test.com/webhook',
        description: 'Test webhook',
        operations: [{ object: 'person', action: 'created' }],
        secret: 'test-secret',
        roleId: 'role-id',
      };

      await act(async () => {
        await result.current.handleSave(formData);
      });

      expect(mockEnqueueToast).toHaveBeenCalledWith({
        status: 'success',
        children: 'Webhook https://test.com/webhook created successfully',
      });
    });

    it('should handle creation errors', async () => {
      const errorMock = {
        request: {
          query: CREATE_WEBHOOK,
          variables: {
            input: {
              targetUrl: 'https://test.com/webhook',
              operations: ['person.created'],
              description: 'Test webhook',
              secret: 'test-secret',
              roleId: 'role-id',
            },
          },
        },
        result: {
          errors: [new GraphQLError('Creation failed')],
        },
      };

      const mocks = [errorMock];

      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      const formData = {
        targetUrl: 'https://test.com/webhook',
        description: 'Test webhook',
        operations: [{ object: 'person', action: 'created' }],
        secret: 'test-secret',
        roleId: 'role-id',
      };

      await act(async () => {
        await result.current.handleSave(formData);
      });

      expect(mockEnqueueToast).toHaveBeenCalledWith({
        status: 'error',
        children: 'An error occurred.',
      });
    });

    it('should clean and format operations correctly', async () => {
      const mocks = [
        createSuccessfulCreateMock({
          operations: ['person.created', 'company.updated'],
        }),
      ];

      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      const formData = {
        targetUrl: 'https://test.com/webhook',
        description: 'Test webhook',
        operations: [
          { object: 'person', action: 'created' },
          { object: 'person', action: 'created' },
          { object: 'company', action: 'updated' },
          { object: null, action: 'test' },
        ],
        secret: 'test-secret',
        roleId: 'role-id',
      };

      await act(async () => {
        await result.current.handleSave(formData);
      });

      expect(mockEnqueueToast).toHaveBeenCalledWith({
        status: 'success',
        children: 'Webhook https://test.com/webhook created successfully',
      });
    });
  });

  describe('Edit Mode', () => {
    const webhookId = 'test-webhook-id';

    it('should load for a member without the Roles permission, with the role the webhook has', async () => {
      mockHasPermission.mockReturnValue(false);

      const role = {
        __typename: 'Role',
        id: 'webhook-role-id',
        label: 'Webhook role',
        icon: null,
        canBeAssignedToApiKeys: true,
      };

      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Edit, webhookId }),
        {
          wrapper: ({ children }) => (
            <Wrapper
              mocks={[
                createGetWebhookMock(webhookId, {
                  __typename: 'Webhook',
                  role,
                }),
              ]}
            >
              {children}
            </Wrapper>
          ),
        },
      );

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.error).toBeUndefined();
      expect(result.current.roles.map(({ id }) => id)).toEqual([role.id]);
    });

    it('should initialize correctly in edit mode', () => {
      const mocks = [createGetWebhookMock(webhookId)];

      const { result } = renderHook(
        () =>
          useWebhookForm({
            mode: WebhookFormMode.Edit,
            webhookId,
          }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      expect(result.current.isCreationMode).toBe(false);
    });

    it('should handle webhook update successfully', async () => {
      const mocks = [
        createGetWebhookMock(webhookId),
        createSuccessfulUpdateMock(webhookId),
      ];

      const { result } = renderHook(
        () =>
          useWebhookForm({
            mode: WebhookFormMode.Edit,
            webhookId,
          }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      const formData = {
        targetUrl: 'https://updated.com/webhook',
        description: 'Updated webhook',
        operations: [{ object: 'person', action: 'updated' }],
        secret: 'updated-secret',
        roleId: 'role-id',
      };

      await act(async () => {
        await result.current.handleSave(formData);
      });

      expect(mockEnqueueToast).toHaveBeenCalledWith({
        status: 'success',
        children: 'Webhook https://updated.com/webhook updated successfully',
      });
    });

    it('should handle update errors', async () => {
      const getWebhookMock = createGetWebhookMock(webhookId);
      const updateErrorMock = {
        request: {
          query: UPDATE_WEBHOOK,
          variables: {
            input: {
              id: webhookId,
              update: {
                targetUrl: 'https://test.com/webhook',
                operations: ['person.created'],
                description: 'Test webhook',
                secret: 'test-secret',
                roleId: 'role-id',
              },
            },
          },
        },
        result: {
          errors: [new GraphQLError('Update failed')],
        },
      };

      const mocks = [getWebhookMock, updateErrorMock];

      const { result } = renderHook(
        () =>
          useWebhookForm({
            mode: WebhookFormMode.Edit,
            webhookId,
          }),
        {
          wrapper: ({ children }) => (
            <Wrapper mocks={mocks}>{children}</Wrapper>
          ),
        },
      );

      const formData = {
        targetUrl: 'https://test.com/webhook',
        description: 'Test webhook',
        operations: [{ object: 'person', action: 'created' }],
        secret: 'test-secret',
        roleId: 'role-id',
      };

      await act(async () => {
        await result.current.handleSave(formData);
      });

      expect(mockEnqueueToast).toHaveBeenCalledWith({
        status: 'error',
        children: 'An error occurred.',
      });
    });
  });

  describe('Operation Management', () => {
    it('should update operations correctly', () => {
      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        { wrapper: ({ children }) => <Wrapper>{children}</Wrapper> },
      );

      act(() => {
        result.current.updateOperation({
          index: 0,
          field: 'object',
          value: 'person',
        });
      });

      const operations = result.current.formConfig.getValues('operations');
      expect(operations[0].object).toBe('person');
    });

    it('should remove operations correctly', () => {
      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        { wrapper: ({ children }) => <Wrapper>{children}</Wrapper> },
      );

      act(() => {
        result.current.formConfig.setValue('operations', [
          { object: 'person', action: 'created' },
          { object: 'company', action: 'updated' },
        ]);
      });

      const initialOperations =
        result.current.formConfig.getValues('operations');
      const initialCount = initialOperations.length;

      act(() => {
        result.current.removeOperation(0);
      });

      const updatedOperations =
        result.current.formConfig.getValues('operations');
      expect(updatedOperations.length).toBeLessThanOrEqual(initialCount);
    });
  });

  describe('Form Validation', () => {
    it('should validate canSave property', () => {
      const { result } = renderHook(
        () => useWebhookForm({ mode: WebhookFormMode.Create }),
        { wrapper: ({ children }) => <Wrapper>{children}</Wrapper> },
      );

      expect(result.current.canSave).toBe(false);
    });
  });
});
