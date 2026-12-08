# src/lib/client/notification

| File                                    | Purpose                                                                                                                |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `constants.ts`                          | Defines browser notification storage key and endpoint constants. See change: `extract-production-functions`.           |
| `create-browser-notification-client.ts` | Exports `create_browser_notification_client` browser capability factory. See change: `extract-production-functions`.   |
| `decode-vapid-key.ts`                   | Exports `decode_vapid_key` URL-safe VAPID decoding. See change: `extract-production-functions`.                        |
| `extraction-contract.spec.ts`           | Verifies destination imports expose selected browser notification helpers. See change: `extract-production-functions`. |
| `normalize-browser-subscription.ts`     | Exports `normalize_browser_subscription` Push API projection. See change: `extract-production-functions`.              |
| `normalize-status.ts`                   | Exports `normalize_status` public device-state projection. See change: `extract-production-functions`.                 |
| `notification-client.ts`                | Defines `NotificationClient` browser subscription lifecycle. See change: `extract-production-functions`.               |
| `types.ts`                              | Defines notification client boundary and public state contracts. See change: `extract-production-functions`.           |
