// Python helper that gets prepended to user code for MCP access
export const TWENTY_MCP_HELPER = `# Auto-injected Twenty MCP helper - provides access to Twenty tools
import os
import json

try:
    import requests
    _REQUESTS_AVAILABLE = True
except ImportError:
    _REQUESTS_AVAILABLE = False

class TwentyMCP:
    """Helper for calling Twenty tools from sandboxed code.

    Two categories of tools exist behind /mcp:

     - MCP-native: execute_tool, learn_tools, load_skills,
       search_help_center, get_tool_catalog, get_workspace_schema,
       list_skills. These are the 7 surfaces exposed directly.

     - Workspace catalog: 250+ CRUD / view / workflow / dashboard tools
       like find_many_companies, create_one_person, update_one_opportunity. These are
       reached through execute_tool as a dispatcher.

    call_tool(name, args) accepts both — catalog tools are routed via
    execute_tool transparently and the envelope is unwrapped, so callers
    see the inner tool's result directly.

    For bulk imports, prefer the higher-level helpers over hand-rolled loops:
     - bulk_upsert(plural, records): batched, idempotent write path (max 200/batch).
       Existing records are not overwritten unless update_existing=True.
     - lookup_by(plural, field, values): bounded { value: id } map for relations.
    """

    _MCP_NATIVE_TOOLS = frozenset({
        'execute_tool',
        'learn_tools',
        'load_skills',
        'search_help_center',
    })

    def __init__(self):
        self.url = os.environ.get('TWENTY_SERVER_URL', '')
        self.token = os.environ.get('TWENTY_API_TOKEN', '')
        self._available = _REQUESTS_AVAILABLE and bool(self.url) and bool(self.token)

    @property
    def available(self) -> bool:
        """Check if MCP bridge is available"""
        return self._available

    def call_tool(self, name: str, arguments: dict = None):
        """
        Call any Twenty tool by name.

        Catalog tools (find_many_companies, create_one_person, …) are routed
        through execute_tool. MCP-native tools are called directly.
        The execute_tool envelope { success, message, result } is
        unwrapped so you always get the inner tool's result back.

        Args:
            name: Tool name (catalog or MCP-native)
            arguments: Tool arguments as a dictionary

        Returns:
            Tool result as parsed JSON

        Example:
            companies = twenty.call_tool('find_many_companies', {'limit': 5})
            # companies == {'records': [...], 'count': '5'}
        """
        if not self._available:
            raise RuntimeError('Twenty MCP bridge not available. Missing requests library or credentials.')

        if name in self._MCP_NATIVE_TOOLS:
            return self._raw_mcp_call(name, arguments)

        wrapped = self._raw_mcp_call('execute_tool', {
            'toolName': name,
            'arguments': arguments or {},
        })
        # execute_tool returns one of:
        #   success: { success: True,  message, result: {...} }
        #   failure: { success: False, message, error }
        # Raise on failure, unwrap on success, pass through unknown shapes.
        if isinstance(wrapped, dict):
            if wrapped.get('success') is False:
                raise Exception(wrapped.get('error') or wrapped.get('message') or
                                f"execute_tool failed for {name}")
            if 'result' in wrapped:
                return wrapped['result']
        return wrapped

    def bulk_upsert(self, plural: str, records: list, batch_size: int = 200,
                    *, update_existing: bool = False):
        """
        Upsert many records in batches, paginating to completion.

        This is the recommended write path for imports: rows are matched to
        existing records on the object's unique fields (e.g. email) server-side,
        so re-running a partial or timed-out import is idempotent. Batches are
        capped at 200 (the platform maximum); the loop runs entirely server-side
        so the agent never pays the per-batch context cost.

        Existing records are protected by default. A row that matches an existing
        record through a unique field and would change its values is NOT written:
        it is counted in 'skipped_existing'. Tell the user and get their answer
        before calling again with update_existing=True. Rows that carry the
        record's 'id' are always updated, which is how you correct records this
        import created.

        Companies are also matched by name (case and spacing ignored), so a
        company that already exists is reused, never created a second time.
        A name shared by several existing companies is NOT written and comes
        back in 'ambiguous_names': ask the user which one is meant.

        Args:
            plural: Plural object name, e.g. 'companies', 'people'.
            records: List of record dicts to upsert.
            batch_size: Records per call (max 200).
            update_existing: Also overwrite existing records matched through a
                unique field. Only after the user agreed.

        Returns:
            { 'created': int, 'updated': int, 'upserted': int, 'unchanged': int,
              'skipped_existing': int,
              'skipped_existing_samples': [ {id, displayName}, ... up to 10 ],
              'ambiguous_names': [ str, ... ], 'repeated_rows': int,
              'failed': int, 'errors': [ {offset, error}, ... up to 10 ],
              'note': str or None, 'ambiguous_note': str or None }
            'note' says what to do when rows were skipped, 'ambiguous_note'
            what to do with 'ambiguous_names'. Both are None when there is
            nothing to do.

        Example:
            summary = twenty.bulk_upsert('people', people_rows)
        """
        size = min(max(int(batch_size), 1), 200)
        created, updated, unchanged, skipped, failed = 0, 0, 0, 0, 0
        skipped_samples, errors = [], []
        ambiguous_names, repeated_rows = [], 0
        update_existing = bool(update_existing)
        required_keys = ['created', 'updated', 'ambiguousNames', 'repeatedRows']
        if not update_existing:
            required_keys += ['unchanged', 'skippedExisting',
                              'skippedExistingRecords']
        for offset in range(0, len(records), size):
            chunk = records[offset:offset + size]
            try:
                result = self.call_tool('upsert_many_' + plural, {
                    'records': chunk,
                    'updateExisting': update_existing,
                    'matchByName': True,
                })
                if not isinstance(result, dict):
                    raise RuntimeError('upsert_many returned no result')
                missing = [key for key in required_keys if key not in result]
                if missing:
                    raise RuntimeError(
                        'upsert_many did not report ' + ', '.join(missing)
                        + '; check these rows before sending them again')
                created += int(result['created'])
                updated += int(result['updated'])
                if not update_existing:
                    unchanged += int(result['unchanged'])
                    skipped += int(result['skippedExisting'])
                    for skipped_record in result['skippedExistingRecords']:
                        if len(skipped_samples) < 10:
                            skipped_samples.append(skipped_record)
                ambiguous_names.extend(result['ambiguousNames'])
                repeated_rows += int(result['repeatedRows'])
            except Exception as exc:
                failed += len(chunk)
                if len(errors) < 10:
                    errors.append({'offset': offset, 'error': str(exc)})
        note = None
        if skipped > 0:
            note = (
                f"{skipped} rows were NOT written: they match existing records and "
                "would change their values. Do not update them in this run. Tell the "
                "user how many and ask whether to update them; only after a yes, "
                "send those rows again with update_existing=True.")
        ambiguous_note = None
        if len(ambiguous_names) > 0:
            ambiguous_note = (
                f"{len(ambiguous_names)} rows were NOT written: several existing "
                "records share each of these names, so the right one is unknown. "
                "Tell the user and ask which record is meant.")
        return {'created': created, 'updated': updated,
                'upserted': created + updated, 'unchanged': unchanged,
                'skipped_existing': skipped,
                'skipped_existing_samples': skipped_samples,
                'ambiguous_names': ambiguous_names,
                'repeated_rows': repeated_rows,
                'failed': failed, 'errors': errors,
                'note': note, 'ambiguous_note': ambiguous_note}
        return summary

    def lookup_by(self, plural: str, field: str, values: list, select: list = None):
        """
        Resolve records by a key field, returning a { value: id } map.

        Use this to build relation lookups (e.g. company domain/name -> id) before
        an import, since relations link by ID. The query is bounded to the distinct
        values you pass (batched with an 'in' filter, max 200 per call), so it never
        reads the whole object into the sandbox.

        Args:
            plural: Plural object name, e.g. 'companies'.
            field: Field path to match on, e.g. 'name' or 'domainName.primaryLinkUrl'.
            values: List of key values referenced by the import.
            select: Fields to return (defaults to the matched field + id).

        Returns:
            dict mapping each found value to its record id. Missing values are absent.

        Example:
            company_ids = twenty.lookup_by('companies', 'name', ['Acme', 'Globex'])
            # { 'Acme': 'uuid-1', 'Globex': 'uuid-2' }
        """
        distinct = [value for value in dict.fromkeys(values) if value is not None]
        select_fields = select or ['id', field]
        mapping = {}
        for offset in range(0, len(distinct), 200):
            chunk = distinct[offset:offset + 200]
            result = self.call_tool('find_many_' + plural, {
                'limit': 200,
                'select': select_fields,
                'filter': self._nest_field_path(field, {'in': chunk}),
            })
            for record in (result.get('records', []) if isinstance(result, dict) else []):
                key = self._read_field_path(record, field)
                if key is not None and key not in mapping:
                    mapping[key] = record.get('id')
        return mapping

    @staticmethod
    def _nest_field_path(field: str, leaf: dict):
        """Turn 'domainName.primaryLinkUrl' + leaf into a nested filter dict."""
        parts = field.split('.')
        nested = leaf
        for part in reversed(parts):
            nested = {part: nested}
        return nested

    @staticmethod
    def _read_field_path(record: dict, field: str):
        """Read a possibly nested field path (e.g. 'domainName.primaryLinkUrl')."""
        current = record
        for part in field.split('.'):
            if not isinstance(current, dict):
                return None
            current = current.get(part)
        return current

    def _raw_mcp_call(self, name: str, arguments: dict = None):
        """Low-level: issue a tools/call against the MCP surface verbatim."""
        response = requests.post(
            f"{self.url}/mcp?mode=meta",
            headers={"Authorization": f"Bearer {self.token}"},
            json={
                "jsonrpc": "2.0",
                "id": 1,
                "method": "tools/call",
                "params": {"name": name, "arguments": arguments or {}}
            },
            timeout=30
        )
        response.raise_for_status()
        result = response.json()

        if "error" in result:
            raise Exception(f"MCP Error: {result['error'].get('message', 'Unknown error')}")

        content = result.get("result", {}).get("content", [])
        if content and content[0].get("type") == "text":
            return json.loads(content[0]["text"])
        return result.get("result")

# --------------------------------------------------------------------------
# \`twenty\` is a pre-built instance of the TwentyMCP class above. It is
# already bound in this module scope — DO NOT \`import twenty\`. There is
# no Python package by that name. Just use it directly, e.g.:
#     companies = twenty.call_tool('find_many_companies', {'limit': 10})
# --------------------------------------------------------------------------
twenty = TwentyMCP()
`;
