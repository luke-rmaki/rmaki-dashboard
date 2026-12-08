# src/lib/server/security

| File                          | Purpose                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `apply-security-headers.ts`   | Exports `apply_security_headers` browser response hardening. See change: `extract-production-functions`.             |
| `assert-request-boundary.ts`  | Exports `assert_request_boundary` host and origin enforcement. See change: `extract-production-functions`.           |
| `boundary-error-response.ts`  | Exports `boundary_error_response` generic public error mapping. See change: `extract-production-functions`.          |
| `boundary-error.ts`           | Defines `BoundaryError` status and safe payload contract. See change: `extract-production-functions`.                |
| `constants.ts`                | Defines payload limit and mutating HTTP method constants. See change: `extract-production-functions`.                |
| `extraction-contract.spec.ts` | Verifies destination imports expose selected security helpers. See change: `extract-production-functions`.           |
| `read-bounded-text.ts`        | Exports `read_bounded_text` streaming byte-limit enforcement. See change: `extract-production-functions`.            |
| `read-validated-json.ts`      | Exports `read_validated_json` content-type, JSON, and schema validation. See change: `extract-production-functions`. |
| `redact-secrets.ts`           | Exports `redact_secrets` longest-first secret replacement. See change: `extract-production-functions`.               |
| `request-hostname.ts`         | Exports `request_hostname` normalized host parsing. See change: `extract-production-functions`.                      |
| `with-timeout.ts`             | Exports `with_timeout` abort-signal deadline wrapper. See change: `extract-production-functions`.                    |
