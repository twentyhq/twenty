import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { useEffect } from 'react';
import { graphql, HttpResponse } from 'msw';
import { expect, within } from 'storybook/test';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { ComponentDecorator } from 'twenty-ui/testing';

import {
  type MetadataEntityKey,
  metadataStoreState,
} from '@/metadata-store/states/metadataStoreState';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { SettingsRolePermissionsVisibilitySection } from '@/settings/roles/role-permissions/visibility/components/SettingsRolePermissionsVisibilitySection';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  NavigationMenuItemType,
  PageLayoutType,
} from '~/generated-metadata/graphql';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedRoles } from '~/testing/mock-data/generated/metadata/roles/mock-roles-data';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const ROLES = mockedRoles.map((role) => ({
  ...role,
  universalIdentifier: `${role.id}-universal-identifier`,
}));

const [ADMIN_ROLE, , , MEMBER_ROLE] = ROLES;

const PERSON_OBJECT = getMockObjectMetadataItemOrThrow('person');
const OPPORTUNITY_OBJECT = getMockObjectMetadataItemOrThrow('opportunity');
const COMPANY_OBJECT = getMockObjectMetadataItemOrThrow('company');
const COMPANY_EMPLOYEES_FIELD = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: COMPANY_OBJECT,
  fieldName: 'employees',
});

const roleComparison = ({
  operator,
  roleUniversalIdentifier,
}: {
  operator: 'EQUAL' | 'NOT_EQUAL';
  roleUniversalIdentifier: string;
}): ConditionalEvaluationNode => ({
  type: 'COMPARISON',
  operator,
  left: { type: 'VARIABLE', path: 'currentRole.universalIdentifier' },
  right: { type: 'LITERAL', value: roleUniversalIdentifier },
});

const IS_MEMBER = roleComparison({
  operator: 'EQUAL',
  roleUniversalIdentifier: MEMBER_ROLE.universalIdentifier,
});
const IS_NOT_MEMBER = roleComparison({
  operator: 'NOT_EQUAL',
  roleUniversalIdentifier: MEMBER_ROLE.universalIdentifier,
});

const MOCKED_DATE = '2026-01-01T00:00:00.000Z';

const setMetadataStoreEntities = ({
  metadataEntityKey,
  entities,
}: {
  metadataEntityKey: MetadataEntityKey;
  entities: object[];
}) =>
  jotaiStore.set(metadataStoreState.atomFamily(metadataEntityKey), {
    current: entities,
    draft: [],
    status: 'up-to-date',
  });

const initializeVisibilityRules = () => {
  jotaiStore.set(settingsDraftRoleFamilyState.atomFamily(MEMBER_ROLE.id), {
    ...DEFAULT_SETTINGS_DRAFT_ROLE,
    ...MEMBER_ROLE,
  });

  setMetadataStoreEntities({
    metadataEntityKey: 'commandMenuItems',
    entities: [
      {
        id: 'enrich-people',
        label: 'Enrich people',
        icon: 'IconSparkles',
        isActive: true,
        conditionalAvailability: IS_NOT_MEMBER,
        availabilityObjectMetadataId: PERSON_OBJECT.id,
      },
    ],
  });

  setMetadataStoreEntities({
    metadataEntityKey: 'navigationMenuItems',
    entities: [
      {
        id: 'pipeline-review',
        type: NavigationMenuItemType.LINK,
        name: 'Pipeline review',
        link: 'https://example.com/pipeline',
        icon: 'IconTargetArrow',
        position: 0,
        isActive: true,
        createdAt: MOCKED_DATE,
        updatedAt: MOCKED_DATE,
        conditionalAvailability: IS_NOT_MEMBER,
      },
    ],
  });

  setMetadataStoreEntities({
    metadataEntityKey: 'pageLayouts',
    entities: [
      {
        id: 'opportunity-page',
        name: 'Opportunity page',
        type: PageLayoutType.RECORD_PAGE,
        objectMetadataId: OPPORTUNITY_OBJECT.id,
      },
      {
        id: 'company-page',
        name: 'Company page',
        type: PageLayoutType.RECORD_PAGE,
        objectMetadataId: COMPANY_OBJECT.id,
      },
    ],
  });

  setMetadataStoreEntities({
    metadataEntityKey: 'pageLayoutTabs',
    entities: [
      {
        id: 'deal-desk',
        pageLayoutId: 'opportunity-page',
        title: 'Deal desk',
        icon: 'IconBriefcase',
        position: 0,
        isActive: true,
        conditionalAvailability: {
          type: 'GROUP',
          logicalOperator: 'OR',
          children: [
            IS_MEMBER,
            roleComparison({
              operator: 'EQUAL',
              roleUniversalIdentifier: ADMIN_ROLE.universalIdentifier,
            }),
          ],
        },
      },
      {
        id: 'company-overview',
        pageLayoutId: 'company-page',
        title: 'Overview',
        position: 0,
        isActive: true,
        conditionalAvailability: null,
      },
    ],
  });

  setMetadataStoreEntities({
    metadataEntityKey: 'pageLayoutWidgets',
    entities: [
      {
        id: 'forecast',
        pageLayoutTabId: 'deal-desk',
        title: 'Forecast',
        isActive: true,
        conditionalAvailability: IS_MEMBER,
      },
      {
        id: 'renewal-risk',
        pageLayoutTabId: 'company-overview',
        title: 'Renewal risk',
        isActive: true,
        conditionalAvailability: {
          type: 'GROUP',
          logicalOperator: 'AND',
          children: [
            IS_MEMBER,
            {
              type: 'COMPARISON',
              operator: 'GREATER_THAN_OR_EQUAL',
              left: {
                type: 'FIELD',
                record: 'currentRecord',
                fieldUniversalIdentifier:
                  COMPANY_EMPLOYEES_FIELD.universalIdentifier,
              },
              right: { type: 'LITERAL', value: 100 },
            },
          ],
        },
      },
    ],
  });
};

// Seeds after ObjectMetadataItemsDecorator, which loads its own mocked navigation items
const VisibilityRulesDecorator: Decorator = (Story) => {
  useEffect(() => {
    initializeVisibilityRules();
  }, []);

  return <Story />;
};

const meta: Meta<typeof SettingsRolePermissionsVisibilitySection> = {
  title:
    'Modules/Settings/Roles/RolePermissions/SettingsRolePermissionsVisibilitySection',
  component: SettingsRolePermissionsVisibilitySection,
  decorators: [
    VisibilityRulesDecorator,
    ObjectMetadataItemsDecorator,
    ComponentDecorator,
    IconsProviderDecorator,
    MemoryRouterDecorator,
  ],
  args: { roleId: MEMBER_ROLE.id },
  parameters: {
    msw: {
      handlers: [
        graphql.query('GetRoles', () =>
          HttpResponse.json({ data: { getRoles: ROLES } }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('Visibility')).toBeVisible();
    await expect(
      await canvas.findByText(`Shown to this role and ${ADMIN_ROLE.label}`),
    ).toBeVisible();
    await expect(canvas.getByText('Command menu · People')).toBeVisible();
    await expect(canvas.getByText('Tab · Opportunity page')).toBeVisible();
    await expect(canvas.getByText('Sidebar')).toBeVisible();
    await expect(canvas.getAllByText('Hidden from this role')).toHaveLength(2);
    await expect(canvas.getByText('Shown only to this role')).toBeVisible();
    await expect(
      canvas.getByText(
        `Depends on this role and the ${COMPANY_EMPLOYEES_FIELD?.label} field`,
      ),
    ).toBeVisible();
  },
};

export const NoRuleNamesTheRole: Story = {
  args: { roleId: 'role-without-rules' },
  beforeEach: () => {
    jotaiStore.set(
      settingsDraftRoleFamilyState.atomFamily('role-without-rules'),
      {
        ...DEFAULT_SETTINGS_DRAFT_ROLE,
        id: 'role-without-rules',
        universalIdentifier: 'role-without-rules-universal-identifier',
      },
    );
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).queryByText('Visibility'),
    ).not.toBeInTheDocument();
  },
};
