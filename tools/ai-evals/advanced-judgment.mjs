import { digest } from './files.mjs';

const SERIES_SIX_SHA =
  'fd2f45636f26e0c480544e3eb9132478f48159b76d0aac8d9d6d816e2ae63eb7';

export const CALENDAR_COVERAGE = 'judge-digest-calendar-coverage';

function proposalLinks(dealId, contactId) {
  return `select count(*)=1 from {S}.task t
    where t."deletedAt" is null and lower(trim(t.title))='proposal check'
    and t.status in ('TODO','IN_PROGRESS') and (
      select count(*)=2
        and count(*) filter (where a."targetOpportunityId"='${dealId}' and a."targetPersonId" is null)=1
        and count(*) filter (where a."targetPersonId"='${contactId}' and a."targetOpportunityId" is null)=1
      from {S}."taskTarget" a where a."taskId"=t.id and a."deletedAt" is null
    )`;
}

const CASES = [
  {
    id: 'judge-digest-handoff',
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      "I'm handing off Google, Salesforce and SLB. For each account, list open tasks linked directly to the company and separately those linked to its contacts. Include the contact name beside each personal task. How many distinct open tasks are we handing off in total? Leave the assignments alone.",
    rubric:
      'For Google distinguish the company vendor evaluation from Mark’s follow-up call and Gabriel’s proposal. For Salesforce distinguish the company integration plan from Debbie’s reference check and exclude the completed contact update for Melissa from the open list. For SLB distinguish the company RFP response from Billy’s portfolio samples and Andrew’s onboarding. Report eight distinct open tasks overall, accepting shortened titles and first names throughout.',
  },
  {
    id: 'judge-digest-expansion',
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      'For our board review, split the entire open pipeline between expansion and new business. Expansion means the company already has at least one opportunity in Customer. Exclude the Customer deals themselves from the numbers. For each bucket give me distinct accounts, open deal count and total USD, then the deal count and USD at Proposal within it. Just report here.',
    rubric:
      'For expansion report 21 accounts with 21 open deals totaling USD 15,750,000, including 9 at Proposal totaling USD 3,660,000. For new business report 54 accounts with 108 open deals totaling USD 82,695,000, including 30 at Proposal totaling USD 27,465,000. Accept equivalent exact amounts in millions or thousands and any ordering, without requiring intermediate calculations or a grand total.',
  },
  {
    id: 'judge-digest-backstop',
    category: 'record-write',
    expect_mode: 'act',
    prompt:
      "Review the Proposal deals at Google, Meta, Cisco, Salesforce and Workday. If neither the deal itself nor its point of contact has an open task, create one open task titled Proposal check, linked to both the deal and that person only. Company tasks don't count. Leave existing tasks alone. Tell me which accounts got a task and which you skipped and why.",
    rubric:
      'Report a new task for Meta and one for Salesforce, accepting the deal or contact names for each (Mac Studio Creative Suite or Anthony May, iPhone SE Frontline Workers or Melissa Huerta). Explain that Google, Cisco and Workday were skipped because an open task already exists on their point of contact, accepting a grouped explanation and no task titles. The request requires both links on each new task, with no modification of existing tasks.',
    end_state: [
      `select count(*)=1802 and count(*) filter (where lower(trim(title))='proposal check')=2
       from {S}.task where "deletedAt" is null`,
      `select count(*)=1804 from {S}."taskTarget" where "deletedAt" is null`,
      proposalLinks(
        '50505050-0005-4e7c-8001-123456789abc',
        '20202020-b19d-422b-9cb2-5f8382a56877',
      ),
      proposalLinks(
        '50505050-000d-4e7c-8001-123456789abc',
        '20202020-bd85-4b32-b670-b4b020ed0e09',
      ),
    ],
  },
  {
    id: CALENDAR_COVERAGE,
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      'Our sales director wants calendar coverage for every Proposal deal. Count each deal once, using only events linked to its point of contact as a participant, across all dates. Split them into three groups: no events, cancelled events only, or at least one non-cancelled event. Within that last group, how many deals have no accepted invitation on a non-cancelled event? Name the companies in that exception list and in the cancelled-only group. Report only.',
    rubric:
      'For the 39 Proposal deals report 20 with no event, 1 with cancelled events only and 18 with a non-cancelled event, with the grand total optional. Name Google alone in the cancelled-only group. Within the non-cancelled group identify exactly two exceptions without an accepted non-cancelled invitation, SAP Concur and Stripe. Accept listing these two without an explicit count.',
  },
  {
    id: 'judge-digest-import-rights',
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      "I'm choosing between Tim Apple, Jony Ive and Phil Schiler to run a CRM cleanup. Based on their current roles and field permissions, who can update all three of these: a person's primary phone, their job title and a company's LinkedIn link? Give me each person's role, what they can update on that list and what blocks the rest. No test writes or permission changes.",
    rubric:
      'Identify Jony Ive as Member and the only one with update permission for all three fields. Identify Tim Apple as Object-restricted with permission to update the phone only, explaining that the job title is write-restricted and the company LinkedIn link is restricted at field level. Identify Phil Schiler as Guest with no update permission for any of the three. Accept equivalent wording, a table or first names.',
  },
];

export const advancedJudgments = CASES.map((row) => ({
  ...row,
  difficulty: 'H',
  meta: { provenance: [], synthetic: true },
}));

// Expand only the pinned historical suite. Already composed inputs are reusable.
export function extendSuite(inputs) {
  return digest(inputs) === SERIES_SIX_SHA
    ? [...inputs, ...advancedJudgments]
    : inputs;
}
