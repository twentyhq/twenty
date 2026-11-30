import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form';
import { MemoryRouter } from 'react-router-dom';
import { FieldMetadataType, SidePanelPages } from 'twenty-shared/types';
import { IconSparkles } from 'twenty-ui/icon';

import { useGetBrowsingContext } from '@/ai-chat/hooks/useGetBrowsingContext';
import { aiChatFormContextRegistrationsState } from '@/ai-chat/states/aiChatFormContextRegistrationsState';
import { type BrowsingContext } from '@/ai-chat/types/BrowsingContext';
import { removeSidePanelAiChatFormContextRegistrations } from '@/ai-chat/utils/removeSidePanelAiChatFormContextRegistrations';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsDataModelFieldFormulaSection } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaSection';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import {
  WorkspaceSurfaceContext,
  type WorkspaceSurfaceContextValue,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const SETTINGS_PATH = '/settings/objects/companies/new-field/configure';

const MAIN_SURFACE: WorkspaceSurfaceContextValue = {
  type: 'main',
  instanceId: 'main',
  ownsRouteLocation: true,
};

const SIDE_PANEL_SURFACE: WorkspaceSurfaceContextValue = {
  type: 'side-panel',
  instanceId: 'side-panel-page',
  ownsRouteLocation: true,
};

const buildSidePanelPage = (page: SidePanelPages, pageId: string) => ({
  page,
  pageId,
  pageTitle: '',
  pageIcon: IconSparkles,
});

const companyObjectMetadataItem = getMockObjectMetadataItemOrThrow('company');

type FormMethods = UseFormReturn<SettingsDataModelFieldFormulaFormValues>;

const renderFormulaSection = ({
  surface = MAIN_SURFACE,
}: {
  surface?: WorkspaceSurfaceContextValue;
} = {}) => {
  const store = createStore();
  const formRef: { current?: FormMethods } = {};
  const browsingContextRef: { current?: () => BrowsingContext | null } = {};

  store.set(currentWorkspaceState.atom, {
    ...mockCurrentWorkspace,
    featureFlags: [
      { key: FeatureFlagKey.IS_FORMULA_FIELD_ENABLED, value: true },
    ],
  });
  setTestObjectMetadataItemsInMetadataStore(
    store,
    getTestEnrichedObjectMetadataItemsMock(),
  );

  const FormulaForm = () => {
    const form = useForm<SettingsDataModelFieldFormulaFormValues>({
      defaultValues: { formula: '', formulaCurrencyCode: '' },
    });

    formRef.current = form;

    return (
      // oxlint-disable-next-line react/jsx-props-no-spreading
      <FormProvider {...form}>
        <SettingsDataModelFieldFormulaSection
          objectMetadataItem={companyObjectMetadataItem}
          fieldType={FieldMetadataType.CURRENCY}
        />
      </FormProvider>
    );
  };

  const BrowsingContextReaderEffect = () => {
    browsingContextRef.current = useGetBrowsingContext().getBrowsingContext;

    return null;
  };

  const Providers = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <MemoryRouter initialEntries={[SETTINGS_PATH]}>
        <I18nProvider i18n={i18n}>{children}</I18nProvider>
      </MemoryRouter>
    </Provider>
  );

  const renderResult = render(
    <Providers>
      <BrowsingContextReaderEffect />
      <WorkspaceSurfaceContext.Provider value={surface}>
        <FormulaForm />
      </WorkspaceSurfaceContext.Provider>
    </Providers>,
  );

  const unmountForm = () =>
    renderResult.rerender(
      <Providers>
        <BrowsingContextReaderEffect />
      </Providers>,
    );

  const getForms = () => {
    const browsingContext = browsingContextRef.current?.();

    return browsingContext?.type === 'settingsPage'
      ? browsingContext.forms
      : undefined;
  };

  const typeUnsavedValue = (
    name: keyof SettingsDataModelFieldFormulaFormValues,
    value: string,
  ) =>
    act(() => {
      formRef.current?.setValue(name, value, { shouldDirty: true });
    });

  return {
    store,
    formRef,
    getForms,
    typeUnsavedValue,
    unmountForm,
  };
};

const focusEditor = (name: string) =>
  act(() => {
    fireEvent.focus(screen.getByRole('textbox', { name }));
  });

describe('SettingsDataModelFieldFormulaSection Ask AI form context', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
  });

  beforeEach(() => {
    window.history.pushState({}, '', SETTINGS_PATH);
  });

  it('sends nothing before the user edits or focuses a formula', () => {
    const { getForms } = renderFormulaSection();

    expect(getForms()).toBeUndefined();
  });

  it('sends the unsaved amount and currency code values and follows focus between the two editors', () => {
    const { getForms, typeUnsavedValue } = renderFormulaSection();

    typeUnsavedValue('formula', 'employees * 2 +');
    typeUnsavedValue('formulaCurrencyCode', "'EUR'");
    focusEditor('Formula');

    expect(getForms()).toEqual([
      {
        id: `field-formula-${companyObjectMetadataItem.id}-new`,
        label: 'Formula field',
        fields: [
          {
            name: 'formula',
            label: 'Formula',
            value: 'employees * 2 +',
            isChanged: true,
          },
          {
            name: 'formulaCurrencyCode',
            label: 'Formula currency',
            value: "'EUR'",
            isChanged: true,
          },
        ],
        lastFocusedFieldName: 'formula',
      },
    ]);

    focusEditor('Formula currency');

    expect(getForms()?.[0].lastFocusedFieldName).toBe('formulaCurrencyCode');
  });

  it('sends the saved values instead of the discarded draft', () => {
    const { getForms, formRef, typeUnsavedValue } = renderFormulaSection();

    typeUnsavedValue('formula', 'employees * 2 +');
    focusEditor('Formula');
    act(() => {
      formRef.current?.reset();
    });

    expect(getForms()?.[0].fields[0]).toEqual({
      name: 'formula',
      label: 'Formula',
      value: '',
      isChanged: false,
    });
  });

  it('drops the form once the user navigates away from the page', () => {
    const { getForms, typeUnsavedValue, unmountForm } = renderFormulaSection();

    typeUnsavedValue('formula', 'employees * 2 +');
    window.history.pushState({}, '', '/settings/objects');

    expect(getForms()).toBeUndefined();

    window.history.pushState({}, '', SETTINGS_PATH);
    unmountForm();

    expect(getForms()).toBeUndefined();
  });

  it('keeps a side panel form after Ask AI replaces the panel, until the panel closes', () => {
    const { getForms, store, typeUnsavedValue, unmountForm } =
      renderFormulaSection({ surface: SIDE_PANEL_SURFACE });

    act(() => {
      store.set(isSidePanelOpenedState.atom, true);
    });
    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(
          SidePanelPages.RoutedPage,
          SIDE_PANEL_SURFACE.instanceId,
        ),
      ]);
    });
    typeUnsavedValue('formulaCurrencyCode', "'EUR'");
    focusEditor('Formula currency');

    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(SidePanelPages.AskAI, 'ask-ai-page'),
      ]);
    });
    unmountForm();

    expect(getForms()?.[0]).toMatchObject({
      lastFocusedFieldName: 'formulaCurrencyCode',
      fields: expect.arrayContaining([
        expect.objectContaining({
          name: 'formulaCurrencyCode',
          value: "'EUR'",
        }),
      ]),
    });

    act(() => {
      store.set(isSidePanelOpenedState.atom, false);
    });
    act(() => {
      store.set(
        aiChatFormContextRegistrationsState.atom,
        removeSidePanelAiChatFormContextRegistrations,
      );
    });
    act(() => {
      store.set(isSidePanelOpenedState.atom, true);
    });

    expect(getForms()).toBeUndefined();
  });

  it('drops a side panel form once the panel moves to another page', () => {
    const { getForms, store, typeUnsavedValue, unmountForm } =
      renderFormulaSection({ surface: SIDE_PANEL_SURFACE });

    act(() => {
      store.set(isSidePanelOpenedState.atom, true);
    });
    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(
          SidePanelPages.RoutedPage,
          SIDE_PANEL_SURFACE.instanceId,
        ),
      ]);
    });
    typeUnsavedValue('formula', 'employees * 2 +');

    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(SidePanelPages.ViewRecord, 'record-page'),
      ]);
    });

    expect(getForms()).toBeUndefined();

    unmountForm();
    act(() => {
      store.set(sidePanelNavigationStackState.atom, [
        buildSidePanelPage(SidePanelPages.AskAI, 'ask-ai-page'),
      ]);
    });

    expect(getForms()).toBeUndefined();
  });
});
