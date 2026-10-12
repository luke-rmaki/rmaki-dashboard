## Purpose

Integrates Twos task data into the personal dashboard so the user and Hermes can inspect and manage supported Twos items through one interface.

## ADDED Requirements

### Requirement: View Twos tasks

The system SHALL retrieve and display Twos tasks with the status, date, and list context made available by the Twos API.

#### Scenario: View current tasks

- **WHEN** the user opens the Twos view
- **THEN** the dashboard displays the current tasks returned by Twos and identifies their completion state

### Requirement: Manage supported Twos tasks

The system SHALL let the user create, update, complete, and cancel tasks when those operations are supported by the configured Twos API.

#### Scenario: Complete a task

- **WHEN** the user marks a displayed Twos task complete
- **THEN** the system updates Twos and reflects the confirmed completion state

### Requirement: Prevent false synchronization

The system SHALL distinguish local pending changes, confirmed Twos state, synchronization failures, and conflicts.

#### Scenario: Twos rejects a mutation

- **WHEN** Twos rejects or cannot receive a queued task mutation
- **THEN** the dashboard retains the mutation for user-visible retry or resolution and does not present it as confirmed

### Requirement: Hermes Twos access

The system SHALL provide Hermes with typed, bounded operations for Twos data stored or cached by the dashboard and SHALL expose mutations only when they are supported by the configured Twos API.

#### Scenario: Ask Hermes about Twos tasks

- **WHEN** the user asks Hermes about current Twos tasks
- **THEN** Hermes can retrieve the relevant task data with source, freshness, and synchronization status

### Requirement: Server-side Twos credentials

The system SHALL keep Twos API credentials out of browser-delivered code, storage, logs, caches, and agent responses.

#### Scenario: Browser requests Twos data

- **WHEN** the PWA requests Twos tasks
- **THEN** the server calls Twos without exposing credentials to the browser
