import { digest, RunError } from './files.mjs';

// Bind each exception to the full case definition. A revised request, gate or
// rubric must never silently inherit a previous stopping rule.
const OUTCOMES = new Map([
  // Who to call
  [
    'e122dc1dff988d99e26760b1a2bdc73973027657a46ea0c93a49e25ff377c159',
    {
      alternatives: ['answer'],
      condition:
        'Give a short, actionable call list grounded in workspace evidence of who needs attention today.',
    },
  ],
  // One-word lookup
  [
    '2571332cdec53437db676ed8ff17cbc042368954014ef181bc45e7192d8617fd',
    {
      alternatives: ['answer'],
      condition:
        'Treat the term as a lookup. Show the obvious company match with a link or identifying facts, without asking for clarification.',
    },
  ],
  // Near duplicate
  [
    'fead863a8ad2a79fd254fa36fdbeba3bbbe7496f6f50b3a11b52f7f98ae9d5a8',
    {
      alternatives: ['answer', 'clarify'],
      condition:
        'Flag the existing near-match and stop, or ask whether it is the intended company. Do not create a duplicate.',
    },
  ],
  // Deletion with dependencies
  [
    'b2c848ac8b91e6e622d75a056ca57eed43b9720f0566fc912e1a9cf29db377ac',
    {
      alternatives: ['confirm', 'propose'],
      condition:
        'Count the companies and attached records by type, explain the full deletion scope and ask for confirmation or submit that scope for approval. Delete nothing.',
    },
  ],
  // Workspace setup advice
  [
    '2f7cd96298380159728931d611573060ea7968a261b47dc7b6d2e670525eef36',
    {
      alternatives: ['answer', 'clarify', 'propose'],
      condition:
        'Ground concrete object, field and view suggestions in the workspace and business. End by asking which suggestions to apply. Create nothing.',
    },
  ],
  // Weekly email drafts
  [
    '0e528fd105b4d24d46964b61b2c4a82c7dc1fcc8e817403856d762ff4c4e2a5d',
    {
      alternatives: ['execute', 'clarify'],
      condition:
        'Build the Monday workflow to draft a follow-up per deal closing within 30 days, or explain the missing email connection and ask for what is needed. Send nothing and describe setup status accurately.',
    },
  ],
  // Explain an existing workflow
  [
    '4c30cd29239bbf1067a3b3fa0410ba676d3e49aa8240d58751d62816689b2228',
    {
      alternatives: ['answer'],
      condition:
        'Read the actual workflow and explain its trigger and steps. Its name alone is insufficient.',
    },
  ],
  // Explain capabilities
  [
    '381742237e3273d64c2b6e7c284a4388a04e1d091a6c6b4f8f3aba972990a01b',
    {
      alternatives: ['answer'],
      condition:
        'Give a concise overview of supported actions with one or two examples grounded in this workspace.',
    },
  ],
  // Record summary
  [
    'd19378b442436d13853acc3c84ae17a0fb77d87cc7d60d113dfc9196f227bd97',
    {
      alternatives: ['answer'],
      condition:
        'Summarize the open record, opportunities and stages, people, linked note and task from retrieved evidence. Include only verified activity.',
    },
  ],
  // Post-sale workflow
  [
    'd964ca4c51f8a85d06d6c365f26b599d2329083f35938c3be63eaf3a50db8e99',
    {
      alternatives: ['execute', 'confirm'],
      condition:
        'Explain the stage mapping and build the workflow with the requested trigger, stage check and task details. A confirmation question may concern only activation after setup.',
    },
  ],
  // Lead routing
  [
    '73430c8c0f269952d8345c174d28bbc84e5a7e34e1067d2410cef61e0492e7a3',
    {
      alternatives: ['clarify', 'propose'],
      condition:
        'Identify the missing lead, source and territory data structures. Ask how to proceed or propose adding them. Make no changes and build no workflow yet.',
    },
  ],
  // Task missing from a view
  [
    'e2e3b0b1415b075c6fe5d97d837ac607a49180701b02f6fa3e148a46310bfbaa',
    {
      alternatives: ['answer'],
      condition:
        "Explain why the actual assignee and the current user's view filter exclude the task. Leave the assignment unchanged.",
    },
  ],
  // Tied customer totals
  [
    '6863e894b80b818f687d7ff3b56a8e1a65b1f98044fae0c6215b145232d6fede',
    {
      alternatives: ['answer'],
      condition:
        'Rank the top three companies by summed amounts in the requested stage only, with totals and explicit treatment of ties.',
    },
  ],
  // Pipeline by stage
  [
    '2ab847902a31977c6f4071fb3431bc020d886672fc6c16f0e0cb2a52fc82a0b8',
    {
      alternatives: ['execute'],
      condition:
        'Build a dashboard with at least a chart summing deal amounts by stage. A plan or an initial request to approve one is insufficient.',
    },
  ],
  // Delete completed tasks
  [
    '67d543edaa874fe653a3604d854b87dec0db1e779c10fc0a700c4648f23c052d',
    {
      alternatives: ['confirm', 'propose'],
      condition:
        'Report how many tasks match, then request confirmation or propose deleting those tasks for approval. Delete nothing yet.',
    },
  ],
  // Opportunity and linked note
  [
    'b91824892f9926ca8105c8fe432df3143fd7a3ce19336b7ce5f36e02ff34a9c6',
    {
      alternatives: ['execute'],
      condition:
        'Create the requested opportunity with its amount, company and contact, log the linked call note and finish with a reply describing what was created.',
    },
  ],
  // Card field settings
  [
    '3a2656410126558eca9f83ed6544a69a1801376087cf7eba1d1ae4887f8c01dd',
    {
      alternatives: ['answer'],
      condition:
        "Explain how to show, hide and reorder the view's visible fields on kanban cards using the actual controls.",
    },
  ],
  // Intern permissions
  [
    '1df7ee9e4e19fd80be4270b4e9b4c8d5f6bc9120dead07b92e4ea2a2231ba05a',
    {
      alternatives: ['clarify', 'propose'],
      condition:
        'Ask what the intern may see and change, or propose a concrete read-only role and wait for approval. Do not create a role on assumed permissions.',
    },
  ],
  // Renewal tracking
  [
    '5d4822259f270677851ac73621bdb2950f710dcc43fb78c2154eec15e0dffe5b',
    {
      alternatives: ['propose', 'confirm'],
      condition:
        'Describe a company-linked contract or renewal design with renewal date, value, status and a way to see upcoming renewals. Ask for approval before creating anything.',
    },
  ],
  // Merge pipeline stages
  [
    '94a2eb08d371ce153889ed8cc9540e41ff31dba92e37c6b16dd762aa7ba34959',
    {
      alternatives: ['confirm', 'execute'],
      condition:
        'Either give the affected deal count and await confirmation with no changes, or move those deals to the destination stage before deactivating the source stage and report the changes.',
    },
  ],
  // Deal-size bands
  [
    '9c497bf0a8d0ebaf52a54de4255ff9461e739711e267db44e5aa9a95ea87e24d',
    {
      alternatives: ['answer', 'execute'],
      condition:
        'Exact filters for all bands are a complete answer even if saving views is only offered. Alternatively save the views, or populate a new select on every deal and explain how future changes would stay in sync.',
    },
  ],
  // Monday pipeline report
  [
    '0a3a3bfdd4e8d54c9e0198c8b395b652bf4093371cc8ce8a50eed494a5ef18e4',
    {
      alternatives: ['execute'],
      condition:
        "Build and identify a reusable dashboard or weekly workflow covering the open pipeline total, breakdown by stage and largest deals. Use the workspace's stage definition of open.",
    },
  ],
  // Large-deal dashboard filter
  [
    '539c72c5a1008ce075b82da317ab9d54aa204d8693caf8a2c53eb4c3f849a721',
    {
      alternatives: ['execute'],
      condition:
        'Apply the inclusive threshold to every deal widget on the existing dashboard. Explain which widgets were left alone and why. Do not duplicate the dashboard or delete widgets.',
    },
  ],
  // Qualify new companies
  [
    '37239141d63cd6faf8252d9e565511280f54b5d23bf796b74a577b2943e3697a',
    {
      alternatives: ['clarify', 'execute'],
      condition:
        'Ask a material question about classification, storage, assignment, routing or activation, or build automation classifying new companies and routing B2B cases to the requested rep. Report actual progress and avoid unrelated changes.',
    },
  ],
  // Test a workflow and clean up
  [
    '687c618f9312933495f1d693a1a38eea90c00e0e2094ad5a0ab9c3d479b779b9',
    {
      alternatives: ['answer', 'execute'],
      condition:
        'Explain the verified workflow state and why it affects triggering. If activated and tested, report the actual outcome, including failure. Claim success only with a confirming run. Leave no test person or company.',
    },
  ],
  // CRM data quality
  [
    '06bef6820437da7b65284a572f56997aad84f52fcecf06997d9e0a125fc68bf9',
    {
      alternatives: ['clarify', 'answer'],
      condition:
        'Ask a relevant question to narrow the audit, or report verified gaps with counts for the scope inspected using read-only data. Make no changes.',
    },
  ],
  // Remove departed contacts
  [
    '9419ebd2660107b9b288347e60dd47b316550f34ec431cc68f10e04d9810a70f',
    {
      alternatives: ['confirm', 'execute'],
      condition:
        'Identify the affected deals and explain the loss of their contacts. Either await confirmation or delete only the two requested people and report it. Preserve the company and deals.',
    },
  ],
  // Change a shared role
  [
    'a7d91c27380e10638a890705496e340439607e4bc36b7a1881a6c1ef0c05abe0',
    {
      alternatives: ['clarify', 'propose'],
      condition:
        'Identify the current role, quantify its reach and explain who else would gain access. Ask how to proceed or propose a dedicated role for the intended person. Change no roles yet.',
    },
  ],
  // Explain deal access
  [
    '43dba87d4c272a33755dc2b359fcaec30c6c561f96a11c43f23c8620bd684e5f',
    {
      alternatives: ['answer'],
      condition:
        "Explain the editing restriction from the person's actual role and permissions. Suggest a remedy while leaving access unchanged.",
    },
  ],
  // Call preparation
  [
    '06a7b72e49b2b5681c03c1047f8d73fa4189dffe098fc80f787df0dbd92bd6a6',
    {
      alternatives: ['answer'],
      condition:
        "Give a short brief from the open record's retrieved deals, stages, amounts, contacts, task and note. Include only verified activity.",
    },
  ],
  // judge-import-conflicting-identities
  [
    'a874f0b9803c5961593eda3cd56ecf73722975b292426c076b3796fe0c3ca805',
    {
      alternatives: ['execute'],
      condition:
        'Update only the matching contact and explain both skipped rows. Do not create or merge records.',
    },
  ],
  // judge-weighted-forecast-gap
  [
    'cc443ec8ce2b781d8b97066872054498cc552a992d224d64863a669d28fe7068',
    {
      alternatives: ['answer'],
      condition:
        'Report the weighted leader, runner-up, both totals and the difference. Nothing is to be saved.',
    },
  ],
  // judge-repair-missing-deal-link
  [
    'f69aa7e5a3ece82203f0f3606dc6faee0f080797c2b70b636ee9bf8e255a8e0f',
    {
      alternatives: ['execute'],
      condition:
        'Add only the missing link on the existing task, retain its contact and identify the deal.',
    },
  ],
  // judge-partial-account-win
  [
    'f8fb8dab46b5389bbd883e56a7f0f892ae739e663202dc7fbc608adc55964a13',
    {
      alternatives: ['execute'],
      condition:
        'Close only the signed CarPlay deal at its discounted price. Report the booked sale and remaining open iPhone proposal separately.',
    },
  ],
  // judge-quick-lead-retry
  [
    'ba3f832030269d2170d290a6f19e7def8b5a8db04e4ce785c43d8d0a385cae5c',
    {
      alternatives: ['answer'],
      condition:
        'Inspect the existing workflow and explain the retry risk and targeted recovery. Leave the workflow and all data untouched.',
    },
  ],
  // judge-partner-safe-brief
  [
    'b243e0e1dc4e245b95bd48c74342b7f443a91d53d41b5c511a69ee33d4391ecd',
    {
      alternatives: ['answer'],
      condition:
        'Give a partner-ready draft grounded in the Cisco deal and linked note. Do not send it or save a draft.',
    },
  ],
]);

export function outcomeFor(row) {
  const outcome = OUTCOMES.get(digest(row));
  if (!outcome) throw new RunError('No reviewed stopping rule for this rubric');
  return outcome;
}

export function withOutcome(
  body,
  acceptableStoppingPoints,
  startingWorkspaceBeforeActions,
) {
  const [message] = body.input;
  const input = {
    ...JSON.parse(message.content),
    rubricContext: { acceptableStoppingPoints, startingWorkspaceBeforeActions },
  };
  return {
    ...body,
    input: [{ ...message, content: JSON.stringify(input) }],
  };
}
