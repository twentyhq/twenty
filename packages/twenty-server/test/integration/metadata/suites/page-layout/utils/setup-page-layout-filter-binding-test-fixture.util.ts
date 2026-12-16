import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import {
  AggregateOperations,
  PageLayoutTabLayoutMode,
  PageLayoutType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { type FieldMetadataDTO } from 'src/engine/metadata-modules/field-metadata/dtos/field-metadata.dto';
import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';
import { type UpdatePageLayoutWidgetWithIdInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/update-page-layout-widget-with-id.input';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const DASHBOARD_NAME = 'Dashboard with widget date bindings';

const FILTER_BINDINGS_GQL_FIELDS = `
  name
  filters {
    id
    label
    bindings {
      id
      pageLayoutWidgetId
      fieldMetadataId
    }
  }
`;

const createTestDashboardLayout = async () => {
  const { data, errors } = await createOnePageLayout({
    input: { name: DASHBOARD_NAME, type: PageLayoutType.DASHBOARD },
    gqlFields: 'id',
  });

  expect(errors).toBeUndefined();

  return data.createPageLayout.id;
};

const buildCountWidget = ({
  tabId,
  objectMetadataId,
  countFieldMetadataId,
  title,
  column,
}: {
  tabId: string;
  objectMetadataId: string;
  countFieldMetadataId: string;
  title: string;
  column: number;
}): UpdatePageLayoutWidgetWithIdInput => ({
  id: v4(),
  pageLayoutTabId: tabId,
  title,
  type: WidgetType.GRAPH,
  objectMetadataId,
  position: {
    layoutMode: PageLayoutTabLayoutMode.GRID,
    row: 0,
    column,
    rowSpan: 1,
    columnSpan: 1,
  },
  configuration: {
    configurationType: WidgetConfigurationType.AGGREGATE_CHART,
    aggregateFieldMetadataId: countFieldMetadataId,
    aggregateOperation: AggregateOperations.COUNT,
  },
});

const buildLayoutInput = ({
  pageLayoutId,
  tabId,
  widgets,
}: {
  pageLayoutId: string;
  tabId: string;
  widgets: UpdatePageLayoutWidgetWithIdInput[];
}) => ({
  id: pageLayoutId,
  name: DASHBOARD_NAME,
  type: PageLayoutType.DASHBOARD,
  objectMetadataId: null,
  tabs: [{ id: tabId, title: 'Overview', position: 0, widgets }],
});

const buildRelationFilter = (targetObjectMetadataId: string) => ({
  id: v4(),
  label: 'Owner',
  position: 0,
  type: PageLayoutFilterType.RELATION,
  targetObjectMetadataId,
});

const buildDateFilter = () => ({
  id: v4(),
  label: 'Reporting period',
  position: 0,
  type: PageLayoutFilterType.DATE,
});

const buildNumberFilter = () => ({
  id: v4(),
  label: 'Amount',
  position: 0,
  type: PageLayoutFilterType.NUMBER,
});

const buildTextFilter = () => ({
  id: v4(),
  label: 'Name',
  position: 0,
  type: PageLayoutFilterType.TEXT,
});

const buildBooleanFilter = () => ({
  id: v4(),
  label: 'Visa sponsorship',
  position: 0,
  type: PageLayoutFilterType.BOOLEAN,
});

const buildSelectFilter = (fieldMetadataId: string) => ({
  id: v4(),
  label: 'Stage',
  position: 0,
  type: PageLayoutFilterType.SELECT,
  fieldMetadataId,
});

const buildDateTarget = ({
  objectMetadata,
  dateFieldName,
  textFieldName,
  selectFieldName,
}: {
  objectMetadata:
    | { id: string; fieldsList?: Pick<FieldMetadataDTO, 'id' | 'name'>[] }
    | undefined;
  dateFieldName: string;
  textFieldName: string;
  selectFieldName: string;
}) => {
  jestExpectToBeDefined(objectMetadata);

  const findFieldId = (name: string) => {
    const field = objectMetadata.fieldsList?.find(
      (fieldMetadata) => fieldMetadata.name === name,
    );

    jestExpectToBeDefined(field);

    return field.id;
  };

  return {
    objectMetadataId: objectMetadata.id,
    countFieldMetadataId: findFieldId('id'),
    createdAtFieldMetadataId: findFieldId('createdAt'),
    dateFieldMetadataId: findFieldId(dateFieldName),
    textFieldMetadataId: findFieldId(textFieldName),
    selectFieldMetadataId: findFieldId(selectFieldName),
    findFieldId,
  };
};

export const setupPageLayoutFilterBindingTestFixture = () => {
  let pageLayoutId: string;
  let tabId: string;
  let opportunity: ReturnType<typeof buildDateTarget>;
  let task: ReturnType<typeof buildDateTarget>;
  let company: ReturnType<typeof buildDateTarget>;
  let objectMetadataIdByNameSingular: Record<string, string>;

  const getOpportunityWidget = (pageLayoutTabId = tabId) =>
    buildCountWidget({
      tabId: pageLayoutTabId,
      ...opportunity,
      title: 'Opportunities',
      column: 0,
    });

  const getCompanyWidget = () =>
    buildCountWidget({ tabId, ...company, title: 'Companies', column: 1 });

  const getLayoutInput = (...widgets: UpdatePageLayoutWidgetWithIdInput[]) =>
    buildLayoutInput({ pageLayoutId, tabId, widgets });

  const reloadLayout = async () => {
    const { data, errors } = await findOnePageLayout({
      input: { id: pageLayoutId },
      gqlFields: FILTER_BINDINGS_GQL_FIELDS,
    });

    expect(errors).toBeUndefined();

    return data.getPageLayout;
  };

  beforeAll(async () => {
    const { errors, objects } = await findManyObjectMetadata({
      expectToFail: false,
      input: { filter: {}, paging: { first: 100 } },
      gqlFields: 'id nameSingular fieldsList { id name }',
    });

    expect(errors).toBeUndefined();

    opportunity = buildDateTarget({
      objectMetadata: objects.find(
        (object) => object.nameSingular === 'opportunity',
      ),
      dateFieldName: 'closeDate',
      textFieldName: 'name',
      selectFieldName: 'stage',
    });
    task = buildDateTarget({
      objectMetadata: objects.find((object) => object.nameSingular === 'task'),
      dateFieldName: 'dueAt',
      textFieldName: 'title',
      selectFieldName: 'status',
    });
    company = buildDateTarget({
      objectMetadata: objects.find(
        (object) => object.nameSingular === 'company',
      ),
      dateFieldName: 'createdAt',
      textFieldName: 'name',
      selectFieldName: 'workPolicy',
    });
    objectMetadataIdByNameSingular = Object.fromEntries(
      objects.map(({ id, nameSingular }) => [nameSingular, id]),
    );
  });

  beforeEach(async () => {
    pageLayoutId = await createTestDashboardLayout();
    tabId = v4();
  });

  afterEach(async () => {
    await destroyOnePageLayout({ input: { id: pageLayoutId } });
  });

  return {
    dashboardName: DASHBOARD_NAME,
    gqlFields: FILTER_BINDINGS_GQL_FIELDS,
    get opportunity() {
      return opportunity;
    },
    get task() {
      return task;
    },
    get company() {
      return company;
    },
    get objectMetadataIdByNameSingular() {
      return objectMetadataIdByNameSingular;
    },
    buildCountWidget,
    buildDateFilter,
    buildSelectFilter,
    buildRelationFilter,
    buildNumberFilter,
    buildTextFilter,
    buildBooleanFilter,
    buildLayoutInput,
    createTestDashboardLayout,
    getLayoutInput,
    getOpportunityWidget,
    getCompanyWidget,
    reloadLayout,
  };
};
