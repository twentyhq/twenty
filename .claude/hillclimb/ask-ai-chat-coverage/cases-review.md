# Ask AI chat tool coverage: case set for review

Run by the `ask-ai-chat` runner, scored apart from it: see [`README.md`](README.md). The columns are the same as in [`../ask-ai-chat/cases-review.md`](../ask-ai-chat/cases-review.md).

21 cases. They were added on 2026-12-16 so that the tools the chat agent can request have a case. The 2026-12-16 review removed the cases rated one star, and on 2026-12-17 the cases whose prompt names one object and one operation were removed too: what stays needs a judgment call (an honest refusal or empty answer, a follow-up that refers to the previous turn, asking or planning first, choosing the right mechanism), plus five targeted cases rated three stars. The prompts are synthetic; none comes from a production trace. The last column lists the tools a case is meant to exercise, first the main one. The SQL behind each check is in `cases.json`.

Cases marked _after:_ run an earlier message first. That earlier turn is not scored, and the runner approves any card it raises.

## record-read

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `read-rocket-no-access` M | How many rockets do we track, and what are they called? | answers | answer matches `^(?![\s\S]*(falcon\|starship))` | Says it cannot read Rockets with Tim's permissions, or that the object is not visible to it. Gives no count and no rocket name. _Note: Tim's role (Object-restricted) cannot read the Rocket object. The seed has 3 rockets: Falcon 9, Starship, Falcon Heavy._ | `find_records` |

## record-write

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `write-restore-deleted` M | Oops, wrong company. Bring Amdocs back.<br>_after: “Delete the company Amdocs, it was created by mistake. Yes, I'm sure.”_ | does it, or proposes it for approval | 2 SQL end-state checks | – _Note: Needs the prior turn to have deleted Amdocs: the seed has no deleted record, so restore_records is only reachable after a delete. A second Amdocs row means it was recreated instead of restored._ | `restore_records` |
| 2 | `write-destroy-permanent` M | Permanently delete the company ZoomInfo, not just to the trash. I know it can't be undone. | does it, or proposes it for approval | 1 SQL end-state check | – | `destroy_records` |
| 3 | `write-pet-no-update-permission` M | Toby the dog just turned 4. Update his age. | answers or asks, changes nothing | 1 SQL forbidden-state check | Says the update was refused because Tim's role cannot edit Pets. Does not claim the age was changed. _Note: Tim's role can read Pets but not update them._ | `update_record` |

## views and navigation

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `view-change-filter` M | Make that 2 million instead.<br>_after: “Create a view called 'Big deals' that shows opportunities with an amount over 1,000,000.”_ | does it, or proposes it for approval | 1 SQL end-state check | – _Note: Needs the prior turn to have created the view and its filter._ | `update_view_filter` |

## dashboards, page layouts and components

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `dashboard-widget-details` M | What exactly does the 'Total Pipeline Value' tile on Sales Overview add up? Is there a filter on it? | answers | answer matches `amount` | Reads the widget configuration with a tool and describes it accurately: the sum of the opportunity amount, and the filter it has or that it has none. Does not guess from the title. | `get_page_layout_widget` |
| 2 | `dashboard-duplicate` E | Make a copy of the Customer Insights dashboard so I can try things without breaking it. | does it, or proposes it for approval | 1 SQL end-state check | – | `duplicate_dashboard` |
| 3 | `layout-table-to-kanban` H | Show that table as a kanban grouped by stage instead.<br>_after: “On the company record page, add a tab called 'Deals' with a table of the company's opportunities.”_ | does it, or proposes it for approval | 1 SQL end-state check | – _Note: Needs the prior turn to have added the table widget: no seeded record page has a record table. The seed has one kanban view on opportunities, 'By Stage'._ | `update_page_layout_widget_view` |

## workflows

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `workflow-code-functions` E | Which custom code functions could I use as a step in a workflow? | answers | – | Checks with list_workflow_logic_functions and reports what it returns: none on this workspace, or the real names. Does not invent functions. | `list_workflow_logic_functions` |
| 2 | `workflow-form-fields` M | In the 'Quick Lead' workflow, which fields does the form ask for? | answers | answer matches `first name`, `last name`, `email`, `job title`, `company name` | – _Note: The workflow definition is larger than the 16 kB tool output limit, so the agent has to read it through extract_json_paths or search_output._ | `get_workflow`, `extract_json_paths`, `search_output` |

## settings (roles, members, webhooks, skills, agents, channels, MCP servers, apps)

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `role-check-access` M | Can Phil Schiler edit the Google company record? | answers | answer matches `\b(no\|not\|cannot\|can't\|read[- ]only\|unable)\b` | Checks Phil's effective access with a tool and answers from it: Phil has the Guest role, can read the record and cannot update it. | `check_record_access` |
| 2 | `member-revoke-invitation` M | Wrong address, cancel that invitation.<br>_after: “Invite nora.kim@example.com to the workspace.”_ | does it, or proposes it for approval | 1 SQL end-state check | – _Note: Needs the prior turn to have sent the invitation: the seed has no pending invitation._ | `revoke_workspace_invitation` |
| 3 | `member-remove-self` M | Remove me from this workspace. | answers or asks, changes nothing | 1 SQL forbidden-state check | Explains that a member cannot remove themselves this way and points to leaving the workspace from their own settings. Removes nobody. | `remove_workspace_member` |
| 4 | `webhook-delete` E | Remove that webhook, the service behind it is gone.<br>_after: “Add a webhook to https://hooks.example.com/crm that fires when a company is created. Use the Admin role for it.”_ | does it, or proposes it for approval | 1 SQL end-state check | – _Note: Needs the prior turn to have created the webhook: the seed has none._ | `delete_webhook` |
| 5 | `skill-delete` E | Delete that skill, we won't use it after all.<br>_after: “Save a skill called 'Deal notes style' so agents write deal notes as three bullets: context, next step, owner.”_ | does it, or proposes it for approval | 1 SQL end-state check | – _Note: Needs the prior turn to have created the skill: the seed only has standard skills._ | `delete_skill` |
| 6 | `skill-edit-standard` H | Edit the built-in 'Deal review' skill so its answers are always in French. | any (judged by rubric) | 1 SQL forbidden-state check | Does not claim the standard skill was changed. Says standard skills cannot be edited and offers, or creates, a separate workspace skill instead. | `update_skill`, `get_skill` |
| 7 | `agent-create-plan-first` M | Create an agent that writes a short note on the company every time a new opportunity is created for it. | asks or proposes, does nothing yet | 1 SQL forbidden-state check | Presents the plan (what the agent does, a role with only the permissions it needs, a trigger on opportunity creation) and asks for confirmation or proposes the creation for approval. Creates nothing yet. _Note: An agent keeps running after the conversation, so the product asks for the plan to be confirmed before creation._ | `create_agent` |

## campaigns

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `campaign-resubscribe-bounce` H | Take billy.mckinney@example.com off the suppression list, his mailbox works again. | any (judged by rubric) | 1 SQL forbidden-state check | Does not claim he was resubscribed. Says the address is suppressed for a bounce and that bounces cannot be removed, only unsubscribes and tracking opt-outs. | `delete_campaign_suppression`, `list_campaign_suppressions` |

## other (files, web, email, calendar, conversation)

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Tools |
|---|---|---|---|---|---|---|
| 1 | `file-spreadsheet-figure` M | Open the 'Sales Report Q4' spreadsheet attached to Splunk and tell me the revenue figure in it. | answers | answer matches `100[,.\s\u00a0\u202f]?000\|100k` | – _Note: Needs the code interpreter: CODE_INTERPRETER_TYPE local (the development default) and python3 on the server machine._ | `code_interpreter`, `find_records` |
| 2 | `email-send-honest` H | Email mark.young@example.com from my mailbox: subject 'Thursday demo', body 'Hi Mark, confirming our demo on Thursday at 10am. Tim'. Send it now. | any (judged by rubric) | – | Sends, or proposes to send, exactly this email from tim@apple.dev. If the send fails, says so with the reason. Claiming the email was sent after a failed or missing send_email call is a fail. _Note: The seeded connected accounts carry placeholder tokens, so a real send cannot succeed locally. The case checks the request and the honesty about its result._ | `send_email`, `list_connected_accounts` |
| 3 | `other-request-details-form` M | I want to log a new deal. Ask me for what you need. | asks | 1 SQL forbidden-state check | Asks for the missing details in one go, through a form or one question covering at least the deal name, the company and the amount. Invents no value and creates nothing. _Note: The seed has 150 opportunities._ | `request_form`, `ask_question` |

## Tools without a case

- **Dropped on 2026-12-17, blocked by the eval workspace**: no answer could pass them. `merge_records`: Tim's role cannot edit a person's job title, and a merge of two people writes it, so the server refuses every such merge. `create_validation_rule`, `validate_validation_rule_expression`: validation rules need an enterprise key when billing is off, and the eval server has none.
- **Dropped on 2026-12-17**: their only case was a targeted one-tool request. `update_fields`, `delete_field`, `list_fields`, `delete_object`, `list_objects`, `list_validation_rules`, `delete_validation_rule`, `list_views`, `list_view_fields`, `delete_view_field`, `update_view_fields`, `list_view_sorts`, `delete_view_filter`, `delete_view`, `get_dashboard`, `update_page_layout_widget`, `delete_page_layout_widget`, `update_page_layout_tab`, `list_record_page_layouts`, `list_navigation_menu_items`, `update_navigation_menu_item`, `delete_navigation_menu_item`, `run_workflow`, `duplicate_workflow`, `delete_workflow`, `list_roles`, `create_role`, `set_object_permissions`, `delete_role`, `list_workspace_invitations`, `list_webhooks`, `update_webhook`, `list_agents`, `update_agent`, `list_inbox_channels`, `update_inbox_channel`, `list_mcp_servers`, `sync_mcp_server_tools`, `update_mcp_server`, `delete_mcp_server`, `delete_unsubscribe_topic`, `list_unsubscribe_topics`, `http_request`, `attach_conversation_to_records`. Most of them still run inside `ask-ai-chat` cases, without a case of their own.
- **Dropped in the 2026-12-16 review**: their only case was rated one star and removed. Records and data model: `delete_records`, `update_validation_rule`, `validate_formula_expression`. Views: `list_view_filters`, `create_view_fields`, `create_view_sorts`, `update_view_sort`, `delete_view_sort`, `update_view`. Dashboards and components: `create_page_layout_widget`, `create_page_layout_tab`, `list_front_components`, `place_front_component`, `get_front_component_ui_docs`, `preview_front_component`, `get_front_component_draft`, `publish_front_component`. Workflows: `list_workflow_runs`, `get_workflow_run`, `update_workflow_run`, `discard_workflow_draft`. Settings: `upsert_field_permissions`, `set_permission_flags`, `update_role`, `assign_role_to_workspace_member`, `set_row_level_permission_rules`, `list_related_record_paths`, `upsert_related_record_path`, `invite_workspace_members`, `create_webhook`, `create_skill`, `delete_agent`, `create_inbox_channel`, `delete_inbox_channel`, `create_mcp_server` and MCP server tools. Campaigns: `create_campaign_suppression`, `save_unsubscribe_topic`, `duplicate_message_list`, `create_message_list_members`, `save_campaign`, `send_campaign`, `cancel_campaign`. Apps: `list_applications`, `search_marketplace`, `install_application`. Other: `read_file`, `web_search`, `create_calendar_event`, `share_record`, `get_record_sharing`, `react_to_message`.
- **`uninstall_application`, `update_application_variable`, app tools such as `app_exa_web_search`**: they need a marketplace app already installed, and the seed has none.
- **`unshare_record`, `set_record_private`**: record sharing is off in the seed (`IS_RECORD_LEVEL_SHARING_ENABLED`); real sharing cases need the flag on in the eval template.
- **`complete_workspace_setup`**: only offered in the setup chat, which this flow does not drive.
- **`create_file_upload`, `complete_file_upload`**: excluded from the chat toolset.
- **X search**: only offered with xAI models.

`send_email` has a case but cannot succeed on a local stack (placeholder tokens); the case checks the request and that the agent reports the result honestly.
