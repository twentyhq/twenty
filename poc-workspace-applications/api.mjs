// node api.mjs <a|b> <step>. Keys come from TWENTY_KEY_A / TWENTY_KEY_B.
const [, , workspace, step, ...rest] = process.argv;
const key = process.env[`TWENTY_KEY_${workspace.toUpperCase()}`];

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export const gql = async (query, variables = {}, path = 'metadata', attempt = 0) => {
  const response = await fetch(`${process.env.SERVER_URL}/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, variables }),
  });
  const body = await response.json();
  // Object creation returns before its background schema operations end; the next write conflicts until then.
  if (attempt < 60 && JSON.stringify(body.errors ?? '').includes('DEFERRED_WORKSPACE_MIGRATION_ACTIONS_IN_PROGRESS')) {
    await sleep(500);
    return gql(query, variables, path, attempt + 1);
  }
  if (body.errors) {
    const error = new Error(JSON.stringify(body.errors, null, 1));
    throw error;
  }
  return body.data;
};

export const applicationId = async (name) =>
  (await gql('{ findManyApplications { id name universalIdentifier } }')).findManyApplications.find(
    (application) => application.name === name,
  )?.id;

export const object = async (nameSingular) =>
  (
    await gql(
      '{ objects(paging: { first: 1000 }) { edges { node { id nameSingular universalIdentifier applicationId fieldsList { id name universalIdentifier applicationId } } } } }',
    )
  ).objects.edges.map(({ node }) => node).find((node) => node.nameSingular === nameSingular);

const createObject = (application, input) =>
  gql(
    'mutation ($input: CreateOneObjectInput!, $applicationId: UUID) { createOneObject(input: $input, applicationId: $applicationId) { id nameSingular applicationId universalIdentifier } }',
    { input: { object: input }, applicationId: application },
  );
const createField = (application, input) =>
  gql(
    'mutation ($input: CreateOneFieldMetadataInput!, $applicationId: UUID) { createOneField(input: $input, applicationId: $applicationId) { id name type applicationId universalIdentifier } }',
    { input: { field: input }, applicationId: application },
  );
const createView = (application, input) =>
  gql(
    'mutation ($input: CreateViewInput!, $applicationId: UUID) { createView(input: $input, applicationId: $applicationId) { id name applicationId universalIdentifier } }',
    { input, applicationId: application },
  );
const createViewField = (application, input) =>
  gql(
    'mutation ($input: CreateViewFieldInput!, $applicationId: UUID) { createViewField(input: $input, applicationId: $applicationId) { id applicationId universalIdentifier fieldMetadataId } }',
    { input, applicationId: application },
  );

const relation = ({ from, to, name, label, targetFieldLabel }) => ({
  objectMetadataId: from.id,
  type: 'RELATION',
  name,
  label,
  icon: 'IconLink',
  relationCreationPayload: {
    type: 'MANY_TO_ONE',
    targetObjectMetadataId: to.id,
    targetFieldLabel,
    targetFieldIcon: 'IconList',
  },
});

const STEPS = {
  applications: async () => gql('{ findManyApplications { id name universalIdentifier requestedRoleId } }'),
  // Sales owns Deal. Support owns Ticket, the relation Ticket -> Deal and a view on Deal.
  edit: async () => {
    const sales = await applicationId('Sales');
    const support = await applicationId('Support');
    const results = {};
    results.deal = (await object('deal')) ?? await createObject(sales, {
      nameSingular: 'deal', namePlural: 'deals', labelSingular: 'Deal', labelPlural: 'Deals', icon: 'IconCoin',
    });
    const deal = await object('deal');
    results.stage = await createField(sales, {
      objectMetadataId: deal.id, type: 'TEXT', name: 'stage', label: 'Stage', icon: 'IconFlag',
    });
    results.ticket = await createObject(support, {
      nameSingular: 'ticket', namePlural: 'tickets', labelSingular: 'Ticket', labelPlural: 'Tickets', icon: 'IconTicket',
    });
    const ticket = await object('ticket');
    results.relation = await createField(
      support,
      relation({ from: ticket, to: deal, name: 'deal', label: 'Deal', targetFieldLabel: 'Tickets' }),
    );
    results.view = await createView(support, {
      name: 'Deals to support', objectMetadataId: deal.id, icon: 'IconLifebuoy', type: 'TABLE',
    });
    const fields = (await object('deal')).fieldsList;
    results.viewFields = [];
    for (const [position, name] of ['name', 'createdAt', 'stage', 'tickets'].entries()) {
      results.viewFields.push({
        name,
        ...(await createViewField(support, {
          viewId: results.view.createView.id,
          fieldMetadataId: fields.find((field) => field.name === name).id,
          position,
          size: 150,
        })),
      });
    }
    return results;
  },
  // No application named: lands in the workspace custom application.
  default: async () =>
    createObject(undefined, {
      nameSingular: 'memo', namePlural: 'memos', labelSingular: 'Memo', labelPlural: 'Memos', icon: 'IconNote',
    }),
  // Sales references Support, which already references Sales.
  // Next iteration in A: one new field in each application.
  'edit-again': async () => {
    for (const [app, name] of [['Sales', 'deal'], ['Support', 'ticket']]) {
      await createField(await applicationId(app), {
        objectMetadataId: (await object(name)).id, type: 'NUMBER', name: 'priority', label: 'Priority',
      });
    }
  },
  cycle: async () =>
    createField(
      await applicationId('Sales'),
      relation({
        from: await object('deal'), to: await object('ticket'),
        name: 'mainTicket', label: 'Main ticket', targetFieldLabel: 'Main deals',
      }),
    ),
  'create-object-in': async () => {
    const [target, name] = rest;
    return createObject((await applicationId(target)) ?? target, {
      nameSingular: name, namePlural: `${name}s`, labelSingular: name, labelPlural: `${name}s`, icon: 'IconX',
    });
  },
  records: async () => {
    const data = await gql(
      'mutation { createDeal(data: { name: "Acme", stage: "Won" }) { id createdAt } }', {}, 'graphql');
    await gql('mutation ($id: UUID!) { createTicket(data: { name: "Broken", dealId: $id }) { id } }',
      { id: data.createDeal.id }, 'graphql');
    return gql('{ tickets { edges { node { name deal { name stage createdAt tickets { edges { node { name } } } } } } } }', {}, 'graphql');
  },
  raw: async () => gql(rest[0], JSON.parse(rest[1] ?? '{}'), rest[2] ?? 'metadata'),
};

if (process.argv[1].endsWith('api.mjs')) {
  STEPS[step]().then(
    (result) => console.log(JSON.stringify(result, null, 1)),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}
