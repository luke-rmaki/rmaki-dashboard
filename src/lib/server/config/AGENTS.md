# src/lib/server/config

| File                          | Purpose                                                                                                               |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `extraction-contract.spec.ts` | Verifies destination imports expose selected config helpers. See change: `extract-production-functions`.              |
| `format-schema-error.ts`      | Exports `format_schema_error` for secret-safe Zod configuration failures. See change: `extract-production-functions`. |
| `load-server-config.ts`       | Exports `load_server_config` process-environment entrypoint. See change: `extract-production-functions`.              |
| `parse-csv.ts`                | Exports `parse_csv` for required comma-delimited settings. See change: `extract-production-functions`.                |
| `parse-server-config.ts`      | Exports `parse_server_config` normalized boundary validation. See change: `extract-production-functions`.             |
| `parse-twos-args.ts`          | Exports `parse_twos_args` string-array JSON validation. See change: `extract-production-functions`.                   |
| `parse-url.ts`                | Exports `parse_url` protocol-constrained URL validation. See change: `extract-production-functions`.                  |
| `schema.ts`                   | Defines raw environment Zod schema and `RawEnv`. See change: `extract-production-functions`.                          |
| `types.ts`                    | Defines snake_case `ServerConfig` contract. See change: `extract-production-functions`.                               |
