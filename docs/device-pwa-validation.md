# Device PWA and Web Push validation record

This record is required before completing OpenSpec task 8.5. Test one installed Android PWA and one installed iOS Home Screen PWA against `https://home.rmaki.tech` over Tailscale. Do not treat desktop Chromium emulation or a server-side push response as device validation.

## Procedure

1. On the device, open `https://home.rmaki.tech` over Tailscale and install it as a standalone application.
2. Launch the installed application from the home screen. Confirm its standalone identity and that Chat, Calendar, Twos, and Settings load without horizontal scrolling.
3. In Settings, explicitly enable notifications and grant the browser permission prompt. Record the per-device subscription status shown by the application.
4. Trigger an approved visible notification from a non-sensitive test condition. Confirm it appears while the PWA is backgrounded and includes only minimal lock-screen information.
5. Tap the notification. Confirm it opens the intended dashboard route.
6. Disable one notification category. Repeat the approved trigger and confirm that category does not display.
7. Create a supported Twos mutation while offline, close or background the application, restore connectivity, then reopen/resume it. Confirm the mutation reaches confirmed or visible failed/conflict state. Do not expect silent iOS Background Sync.

## Android record

| Field                                       | Result                                                               |
| ------------------------------------------- | -------------------------------------------------------------------- |
| Device / Android version                    | Pixel 6 Pro / Android 17                                             |
| Browser / PWA host version                  | Firefox installed PWA                                                |
| Installed standalone                        | Yes                                                                  |
| Permission prompt result                    | Granted                                                              |
| Subscription status                         | Active                                                               |
| Visible notification received               | Yes — generic Hermes update                                          |
| Notification route opened                   | Yes — Chat (`/`)                                                     |
| Opt-out prevented delivery                  | Yes — Calendar category skipped server-side; no device notification  |
| Offline Twos result after foreground/resume | Pending while offline, then synchronized after connectivity returned |
| Notes / failures                            | None observed                                                        |

## iOS record

Deferred on 2026-12-08: no iOS test device is available. This is not an iOS pass; OpenSpec task 8.5 remains open.

| Field                                       | Result |
| ------------------------------------------- | ------ |
| Device / iOS version                        |        |
| Browser / Home Screen PWA host version      |        |
| Installed standalone                        |        |
| Permission prompt result                    |        |
| Subscription status                         |        |
| Visible notification received               |        |
| Notification route opened                   |        |
| Opt-out prevented delivery                  |        |
| Offline Twos result after foreground/resume |        |
| Notes / failures                            |        |

## Pass criteria

Both records must show a visible notification, correct route opening, category opt-out, and a clearly documented offline retry result. A delayed or absent retry while iOS is suspended is expected behavior, not a defect, provided the persisted mutation retries when the application next runs.
