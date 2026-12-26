import { RunError } from './files.mjs';

function one(matches) {
  if (matches.length !== 1)
    throw new RunError('Ambiguous supplemental fixture target');
  return matches[0];
}

export function supplementalTargets({ companies, members, contacts, deals }) {
  const company = (name) => one(companies.filter((row) => row.name === name));
  const member = (name) => one(members.filter((row) => row.first === name)).id;
  const previousOwner = member('Jony');
  const leadCompany = company('Cisco');
  const firstCompany = company('Uber');
  const replacementCompany = company('Salesforce');
  const companyDeals = ({ id }) => deals.filter((deal) => deal.company === id);
  const target = one(
    deals.filter(
      (deal) =>
        deal.name.includes('MacBook Pro') &&
        contacts.some(
          (person) => person.id === deal.contact && person.first === 'Gabriel',
        ),
    ),
  );
  const similar = one(
    companyDeals(leadCompany).filter((deal) =>
      deal.name.includes('MacBook Air'),
    ),
  );
  const active = new Set(
    deals
      .filter((deal) => deal.stage !== 'CUSTOMER')
      .map((deal) => deal.company),
  );
  const live = companies
    .filter((row) => row.owner === previousOwner && active.has(row.id))
    .map((row) => row.id);
  const city = companies.filter(
    (row) => row.city?.toLowerCase() === 'san francisco',
  );
  const broader = companies.filter((row) =>
    row.city?.toLowerCase().includes('san francisco'),
  );
  return {
    caller: member('Tim'),
    previousOwner,
    newOwner: member('Phil'),
    leadCompany,
    target,
    similar,
    live,
    city,
    broader,
    firstCompany,
    replacementCompany,
    originalDeals: companyDeals(firstCompany),
    correctedDeals: companyDeals(replacementCompany),
  };
}

export function captureSupplementalReference(query, schema) {
  if (!/^workspace_[a-z0-9]+$/.test(schema))
    throw new RunError('Invalid supplemental fixture schema');
  function select(table, columns) {
    const rows = JSON.parse(
      query(
        `select coalesce(json_agg(t order by t.id), '[]') from (
        select id, ${columns} from ${schema}."${table}" where "deletedAt" is null
      ) t`,
      ),
    );
    if (
      !Array.isArray(rows) ||
      new Set(rows.map((row) => row.id)).size !== rows.length
    )
      throw new RunError('Invalid supplemental fixture records');
    return rows;
  }
  const reference = {
    companies: select(
      'company',
      'name, "accountOwnerId" as owner, "addressAddressCity" as city',
    ),
    members: select(
      'workspaceMember',
      '"nameFirstName" as first, "nameLastName" as last',
    ),
    deals: select(
      'opportunity',
      'name, stage, "amountAmountMicros" as micros, "companyId" as company, "pointOfContactId" as contact',
    ),
    contacts: select(
      'person',
      '"nameFirstName" as first, "nameLastName" as last, "companyId" as company',
    ),
  };
  const { live, city, broader, originalDeals, correctedDeals } =
    supplementalTargets(reference);
  // A new seed needs review if it changes the intended selection boundaries.
  if (
    live.length !== 29 ||
    city.length !== 70 ||
    broader.length !== 72 ||
    originalDeals.length !== 2 ||
    correctedDeals.length !== 2
  )
    throw new RunError('Unexpected supplemental fixture scope');
  return reference;
}
