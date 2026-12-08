# src/lib/server/notifications/endpoint

| File                                    | Purpose                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-notification-request.ts`       | Exports `invalid_notification_request` stable validation response. See change: `extract-production-functions`.                  |
| `notification-json.ts`                  | Exports `notification_json` and private no-store headers. See change: `extract-production-functions`.                           |
| `notification-subscription-response.ts` | Exports `notification_subscription_response` method dispatch and response contract. See change: `extract-production-functions`. |
| `parse-notification-json.ts`            | Exports `parse_notification_json` malformed-body normalization. See change: `extract-production-functions`.                     |
| `schemas.ts`                            | Defines strict notification endpoint schemas. See change: `extract-production-functions`.                                       |
| `types.ts`                              | Defines `NotificationEndpointService` boundary. See change: `extract-production-functions`.                                     |
