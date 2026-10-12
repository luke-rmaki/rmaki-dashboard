## Purpose

Delivers the dashboard as a consistent, installable, offline-tolerant mobile web application on supported iOS and Android devices.

## ADDED Requirements

### Requirement: Installable application

The system SHALL provide a valid web app manifest, service worker, application identity, icons, and secure delivery needed for installation as a standalone PWA on supported iOS and Android devices.

#### Scenario: Install on a supported device

- **WHEN** the user adds the dashboard to the device home screen
- **THEN** it launches with the configured standalone application identity and presentation

### Requirement: Offline application shell

The system SHALL load the application shell and clearly identified previously cached data when the server is temporarily unreachable.

#### Scenario: Reopen without connectivity

- **WHEN** the user launches the installed PWA without connectivity after a successful prior load
- **THEN** the application shell opens and indicates which displayed data may be stale

### Requirement: Deferred synchronization

The system SHALL queue supported offline Twos mutations and retry them when connectivity and application execution permit, without requiring the iOS Background Sync API.

#### Scenario: Connectivity returns on iOS

- **WHEN** queued mutations exist and the user next opens or resumes the PWA with connectivity
- **THEN** synchronization retries and each mutation reaches confirmed or user-visible failed state

### Requirement: Web Push notifications

The system SHALL let the user explicitly enable or disable supported Web Push notifications and SHALL display notification delivery status per device subscription.

#### Scenario: Enable notifications

- **WHEN** the user requests notifications from an installed, supported PWA and grants browser permission
- **THEN** the server stores the device subscription and can send visible notifications for enabled event categories

### Requirement: Responsive mobile interaction

The system SHALL support primary workflows at common phone and tablet viewport sizes without requiring horizontal page scrolling.

#### Scenario: Use chat on a phone

- **WHEN** the chat interface is opened at a supported phone width
- **THEN** conversation content, composer controls, and active agent state remain operable within the viewport

### Requirement: Shared visual tokens

All authored design colors and fixed sizing values SHALL reference centralized CSS custom properties. Literal `0`, percentages, `auto`, viewport units, and media-query breakpoints are exempt.

#### Scenario: Add component styling

- **WHEN** a component introduces a design color, fixed spacing, fixed dimension, font size, line height, or radius
- **THEN** its style references a centralized CSS custom property rather than declaring a raw value locally
