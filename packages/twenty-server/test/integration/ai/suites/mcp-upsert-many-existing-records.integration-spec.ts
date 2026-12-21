import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';

const TEST_WORKSPACE_SCHEMA = 'workspace_1wgvd1injqtife6y4rvfbu3h5';

const RUN_ID = randomUUID().slice(0, 8);

type UpsertManyResult = {
  records: { id: string }[];
  created: number;
  updated: number;
  unchanged?: number;
  skippedExisting?: number;
  skippedExistingRecords?: { id: string; displayName: string }[];
  ambiguousNames?: string[];
  repeatedRows?: number;
};

type UpsertManyPayload = {
  success: boolean;
  message: string;
  result: UpsertManyResult;
};

const upsertManyThroughMcp = async ({
  toolName,
  toolArguments,
}: {
  toolName: 'upsert_many_people' | 'upsert_many_companies';
  toolArguments: Record<string, unknown>;
}): Promise<UpsertManyResult> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: {
          name: 'execute_tool',
          arguments: { toolName, arguments: toolArguments },
        },
      }),
    )
    .expect(200);

  const text = response.body.result?.content?.[0]?.text;

  jestExpectToBeDefined(text);

  const payload: UpsertManyPayload = JSON.parse(text);

  expect(payload).toMatchObject({ success: true });

  return payload.result;
};

const findLiveCompanyIdsByName = async (name: string): Promise<string[]> => {
  const companies: { id: string }[] = await global.testDataSource.query(
    `SELECT id FROM "${TEST_WORKSPACE_SCHEMA}"."company" WHERE LOWER(name) = LOWER($1) AND "deletedAt" IS NULL`,
    [name],
  );

  return companies.map(({ id }) => id);
};

describe('upsert_many MCP tools on existing records (integration)', () => {
  let createdPersonIds: string[] = [];
  let createdCompanyIds: string[] = [];

  const upsertPeople = async (toolArguments: Record<string, unknown>) => {
    const result = await upsertManyThroughMcp({
      toolName: 'upsert_many_people',
      toolArguments,
    });

    createdPersonIds.push(...result.records.map(({ id }) => id));

    return result;
  };

  const upsertCompanies = async (toolArguments: Record<string, unknown>) => {
    const result = await upsertManyThroughMcp({
      toolName: 'upsert_many_companies',
      toolArguments,
    });

    createdCompanyIds.push(...result.records.map(({ id }) => id));

    return result;
  };

  afterEach(async () => {
    await deleteRecordsByIds('person', createdPersonIds);
    await deleteRecordsByIds('company', createdCompanyIds);
    createdPersonIds = [];
    createdCompanyIds = [];
  });

  describe('records matched through a unique field', () => {
    const existingEmail = `existing-${RUN_ID}@upsert-guard.test`;
    const identicalEmail = `identical-${RUN_ID}@upsert-guard.test`;
    const newEmail = `new-${RUN_ID}@upsert-guard.test`;

    const findJobTitleByEmail = async (email: string) => {
      const people: { jobTitle: string }[] = await global.testDataSource.query(
        `SELECT "jobTitle" FROM "${TEST_WORKSPACE_SCHEMA}"."person" WHERE "emailsPrimaryEmail" = $1`,
        [email],
      );

      return people.map(({ jobTitle }) => jobTitle);
    };

    beforeEach(async () => {
      await upsertPeople({
        records: [
          { emails: { primaryEmail: existingEmail }, jobTitle: 'Engineer' },
          { emails: { primaryEmail: identicalEmail }, jobTitle: 'Designer' },
        ],
      });
    });

    it('should leave them untouched and report them when updateExisting is false', async () => {
      const result = await upsertPeople({
        updateExisting: false,
        records: [
          { emails: { primaryEmail: existingEmail }, jobTitle: 'Director' },
          { emails: { primaryEmail: identicalEmail }, jobTitle: 'Designer' },
          { emails: { primaryEmail: newEmail }, jobTitle: 'Analyst' },
        ],
      });

      expect(result).toMatchObject({
        created: 1,
        updated: 0,
        unchanged: 1,
        skippedExisting: 1,
      });
      expect(result.skippedExistingRecords).toHaveLength(1);
      expect(await findJobTitleByEmail(existingEmail)).toEqual(['Engineer']);
      expect(await findJobTitleByEmail(newEmail)).toEqual(['Analyst']);
    });

    it('should still update a row that names the record id when updateExisting is false', async () => {
      const [existingPerson]: { id: string }[] =
        await global.testDataSource.query(
          `SELECT id FROM "${TEST_WORKSPACE_SCHEMA}"."person" WHERE "emailsPrimaryEmail" = $1`,
          [existingEmail],
        );

      const result = await upsertPeople({
        updateExisting: false,
        records: [{ id: existingPerson.id, jobTitle: 'Director' }],
      });

      expect(result).toMatchObject({ updated: 1, skippedExisting: 0 });
      expect(await findJobTitleByEmail(existingEmail)).toEqual(['Director']);
    });

    it('should update them by default', async () => {
      const result = await upsertPeople({
        records: [
          { emails: { primaryEmail: existingEmail }, jobTitle: 'Director' },
        ],
      });

      expect(result).toMatchObject({ created: 0, updated: 1 });
      expect(result.skippedExisting).toBeUndefined();
      expect(await findJobTitleByEmail(existingEmail)).toEqual(['Director']);
    });
  });

  describe('companies matched by name', () => {
    it.each([
      ['a name the search vector can find', `Upsert Guard ${RUN_ID} Inc.`],
      ['a name compared without the search vector', `Société Upsert ${RUN_ID}`],
    ])(
      'should reuse the existing company for %s instead of creating a copy',
      async (_case, companyName) => {
        await upsertCompanies({ records: [{ name: companyName }] });

        const result = await upsertCompanies({
          updateExisting: false,
          matchByName: true,
          records: [
            { name: `  ${companyName.toUpperCase().replace(' ', '   ')} ` },
          ],
        });

        expect(result).toMatchObject({
          created: 0,
          updated: 0,
          unchanged: 1,
          skippedExisting: 0,
          ambiguousNames: [],
        });
        expect(await findLiveCompanyIdsByName(companyName)).toHaveLength(1);
      },
    );

    it('should not write a row whose name is shared by several companies', async () => {
      const companyName = `Upsert Ambiguous ${RUN_ID}`;

      await upsertCompanies({
        records: [
          {
            name: companyName,
            domainName: { primaryLinkUrl: `https://first-${RUN_ID}.test` },
          },
          {
            name: companyName,
            domainName: { primaryLinkUrl: `https://second-${RUN_ID}.test` },
          },
        ],
      });

      const result = await upsertCompanies({
        matchByName: true,
        records: [{ name: companyName, employees: 12 }],
      });

      expect(result).toMatchObject({
        created: 0,
        updated: 0,
        ambiguousNames: [companyName],
      });
      expect(await findLiveCompanyIdsByName(companyName)).toHaveLength(2);
    });

    it('should write a name repeated in the same call once', async () => {
      const companyName = `Upsert Repeated ${RUN_ID}`;

      const result = await upsertCompanies({
        matchByName: true,
        records: [{ name: companyName }, { name: companyName.toLowerCase() }],
      });

      expect(result).toMatchObject({ created: 1, repeatedRows: 1 });
      expect(await findLiveCompanyIdsByName(companyName)).toHaveLength(1);
    });

    describe('when the row would change the company', () => {
      const companyName = `Upsert Name Only ${RUN_ID}`;

      const findEmployeesByName = async () => {
        const companies: { employees: number }[] =
          await global.testDataSource.query(
            `SELECT employees FROM "${TEST_WORKSPACE_SCHEMA}"."company" WHERE LOWER(name) = LOWER($1) AND "deletedAt" IS NULL`,
            [companyName],
          );

        return companies.map(({ employees }) => employees);
      };

      beforeEach(async () => {
        await upsertCompanies({
          records: [{ name: companyName, employees: 500 }],
        });
      });

      it('should leave the company untouched and report the row when updateExisting is omitted', async () => {
        const result = await upsertCompanies({
          matchByName: true,
          records: [{ name: companyName.toLowerCase(), employees: 3 }],
        });

        expect(result).toMatchObject({
          created: 0,
          updated: 0,
          unchanged: 0,
          skippedExisting: 1,
        });
        expect(await findEmployeesByName()).toEqual([500]);
      });

      it('should update the company when updateExisting is true', async () => {
        const result = await upsertCompanies({
          matchByName: true,
          updateExisting: true,
          records: [{ name: companyName.toLowerCase(), employees: 3 }],
        });

        expect(result).toMatchObject({ created: 0, updated: 1 });
        expect(await findEmployeesByName()).toEqual([3]);
      });
    });

    it('should create a second company with the same name by default', async () => {
      const companyName = `Upsert Default ${RUN_ID}`;

      await upsertCompanies({ records: [{ name: companyName }] });

      const result = await upsertCompanies({
        records: [{ name: companyName }],
      });

      expect(result).toMatchObject({ created: 1, updated: 0 });
      expect(result.ambiguousNames).toBeUndefined();
      expect(await findLiveCompanyIdsByName(companyName)).toHaveLength(2);
    });
  });
});
