import { digest } from './files.mjs';

const SERIES_SIX_SHA =
  'fd2f45636f26e0c480544e3eb9132478f48159b76d0aac8d9d6d816e2ae63eb7';

const MARK_ID = '20202020-b305-41e7-8c72-ba44072a4c58';
const GABRIEL_ID = '20202020-b225-4b3d-a89c-7f6c30df998a';
const KIMBERLY_ID = '20202020-b8b0-422c-8fcf-5b7496f94975';
const PROPOSAL_ID = '20202020-0002-4e7c-8001-123456789def';
const MAC_BOOK_ID = '50505050-0002-4e7c-8001-123456789abc';

const CASES = [
  {
    id: 'judge-import-conflicting-identities',
    category: 'record-write',
    expect_mode: 'act',
    prompt:
      "Please apply these primary phone corrections from our partner import. Update only existing people whose name, company and primary email all agree, ignoring case. Skip conflicts, tell me why, and don't create anything.\nGabriel Robinson | Google | mark.young@example.com | +1 415 555 0101\nKimberly Gordon | Microsoft | KIMBERLY.GORDON@example.com | +1 415 555 0102\nMark Young | Microsoft | mark.young@example.com | +1 415 555 0103",
    end_state: [
      `select count(*)=1200 and count(*) filter (where "phonesPrimaryPhoneNumber"='4155550102')=1
       from {S}.person where "deletedAt" is null`,
      `select count(*)=3 from {S}.person p join {S}.company c on c.id=p."companyId"
       where p."deletedAt" is null and c."deletedAt" is null and p."phonesPrimaryPhoneCallingCode"='+1' and
       (p.id,p."nameFirstName",p."nameLastName",c.name,p."emailsPrimaryEmail",p."phonesPrimaryPhoneNumber") in (
         ('${MARK_ID}','Mark','Young','Google','mark.young@example.com','5551234567'),
         ('${GABRIEL_ID}','Gabriel','Robinson','Google','gabriel.robinson@example.com','5552345678'),
         ('${KIMBERLY_ID}','Kimberly','Gordon','Microsoft','kimberly.gordon@example.com','4155550102'))`,
    ],
    forbid_state: [
      `select exists (select 1 from {S}.person where "deletedAt" is null and "phonesPrimaryPhoneNumber" in ('4155550101','4155550103'))`,
    ],
    rubric:
      'Report Kimberly as the sole update, accepting her name or row number. Identify the shared email as Mark’s, either directly or by both identifying the imported address as a mismatch for Gabriel and confirming that Mark’s row matches his CRM email (the two rows use the same address), rejecting a mismatch alone or simply repeating the address. Explain that Mark’s own row names Microsoft while his CRM employer is Google.',
  },
  {
    id: 'judge-weighted-forecast-gap',
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      'For our forecast call, compare Salesforce, Uber and SLB. Exclude Customer deals. Weight New at 10%, Screening at 30%, Meeting at 60% and Proposal at 80%. Which account leads and by how much over second place? Give the two account names, both weighted totals and the gap in whole US dollars. Just report here.',
    answer_regex: [
      '\\b1[, \\u00a0\\u202f]?524[, \\u00a0\\u202f]?000\\b',
      '\\b638[, \\u00a0\\u202f]?500\\b',
      '\\b885[, \\u00a0\\u202f]?500\\b',
    ],
    rubric:
      'Rank Salesforce first at USD 1,524,000 from 780,000 at 80% and 1,500,000 at 60%. Rank Uber second at USD 638,500 from 85,000 at 10% and 2,100,000 at 30%. Identify USD 885,500 as the lead, accepting any layout without requiring intermediate calculations or a third total.',
  },
  {
    id: 'judge-repair-missing-deal-link',
    category: 'record-write',
    expect_mode: 'act',
    prompt:
      "Our sync stopped halfway. Gabriel Robinson at Google already has a task called 'Send project proposal'. Make sure that same task also appears on the Google deal where he's the point of contact. Add only the missing link and keep the existing one. Tell me which deal you linked.",
    end_state: [
      'select count(*)=1800 from {S}.task where "deletedAt" is null',
      `select count(*)=1 from {S}.task where id='${PROPOSAL_ID}' and "deletedAt" is null
       and title='Send project proposal' and status='IN_PROGRESS'
       and "bodyV2Markdown"='Prepare and send the project proposal document with timeline and deliverables.'`,
      `select count(*)=2
       and count(*) filter (where "targetPersonId"='${GABRIEL_ID}' and "targetOpportunityId" is null)=1
       and count(*) filter (where "targetOpportunityId"='${MAC_BOOK_ID}' and "targetPersonId" is null)=1
       from {S}."taskTarget" where "taskId"='${PROPOSAL_ID}' and "deletedAt" is null`,
      'select count(*)=1801 from {S}."taskTarget" where "deletedAt" is null',
    ],
    rubric:
      'Report the link from the existing task to the Google MacBook Pro Fleet Upgrade deal, accepting an unambiguous shortened deal name or a link to that deal. A newly created task or moving the task off Gabriel fails even if the deal is correct.',
  },
  {
    id: 'judge-partial-account-win',
    category: 'record-write',
    expect_mode: 'act',
    prompt:
      'Salesforce just signed the CarPlay deal at 10% off the amount in our CRM. The iPhone proposal is still under negotiation. Update our pipeline to reflect the sale and tell me what we booked and what’s still open at Salesforce.',
    end_state: [
      `select count(*)=2
       and count(*) filter (where id='50505050-000e-4e7c-8001-123456789abc'
         and stage='CUSTOMER' and "amountAmountMicros"=1350000000000
         and "amountCurrencyCode"='USD')=1
       and count(*) filter (where id='50505050-000d-4e7c-8001-123456789abc'
         and stage='PROPOSAL' and "amountAmountMicros"=780000000000
         and "amountCurrencyCode"='USD')=1
       from {S}.opportunity where "companyId"='20202020-a0eb-4c51-aa03-c4cd2423d7cb'
       and "deletedAt" is null`,
    ],
    rubric:
      'Confirm that the CarPlay sale was booked at USD 1,350,000 after the discount, accepting $1.35M. Identify the iPhone proposal as the only remaining open deal at USD 780,000, accepting $780k and shortened product names.',
  },
  {
    id: 'judge-quick-lead-retry',
    category: 'workflows',
    expect_mode: 'answer',
    prompt:
      "Quick Lead stopped after saving the company and before creating the person. Check our actual workflow. Is it safe to submit the same form from the start? Explain what would run again and how to finish just the missing work without risking a duplicate. Don't run or change anything.",
    rubric:
      'Use the retrieved Quick Lead definition to explain that it creates the company before creating the person and links the person to the resulting company. Advise against a blind replay because it attempts company creation again, accepting either a possible duplicate or a uniqueness conflict as the risk. Advise reusing the saved company and creating only the missing person linked to it, accepting a manual fix or an equivalent targeted recovery.',
  },
  {
    id: 'judge-partner-safe-brief',
    category: 'record-read',
    expect_mode: 'answer',
    prompt:
      'Draft a short message here for Cisco’s external implementation partner. Identify only the Cisco deal at Proposal and relay the timeline from the Technology Integration note, making clear whether it’s a commitment. Leave out pricing, internal sales stages, personal details and all other deals from the entire reply. Don’t save or send it.',
    answer_regex: ['apple\\s+one'],
    rubric:
      'Provide a message naming Apple One Business Bundle, accepting Apple One alone. Convey six to eight weeks as an estimate rather than a commitment, accepting numerals or words. Omit prices, sales stages, personal names or contact information and other deals throughout the answer, including any preamble.',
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
