## Purpose

Provides read-only Google Calendar context in the dashboard and to Hermes while protecting calendar credentials and preventing accidental calendar modification.

## ADDED Requirements

### Requirement: Read calendar events

The system SHALL retrieve and display Google Calendar events for a user-selected date range, including each available event's calendar, title, start, end, all-day status, and location.

#### Scenario: View upcoming events

- **WHEN** the user opens the calendar view for a date range
- **THEN** the dashboard displays the events returned for that range in chronological order

### Requirement: Read-only calendar access

The system SHALL NOT create, update, delete, accept, or decline Google Calendar events in the MVP.

#### Scenario: Calendar data is displayed

- **WHEN** the user or Hermes reads a calendar event
- **THEN** no mutation is sent to Google Calendar

### Requirement: Calendar failure and freshness visibility

The system SHALL distinguish current calendar results from unavailable or stale cached results and SHALL communicate the last successful refresh when cached data is shown.

#### Scenario: Google Calendar is unavailable

- **WHEN** a refresh fails and cached events are available
- **THEN** the system displays the cached events with a stale indicator and the time of the last successful refresh

### Requirement: Hermes calendar access

The system SHALL provide Hermes with a typed, bounded read operation for Calendar data stored or cached by the dashboard, including source and freshness metadata.

#### Scenario: Ask Hermes about upcoming events

- **WHEN** the user asks Hermes a question about events in a specified date range
- **THEN** Hermes can retrieve the relevant Calendar data without receiving a Calendar mutation capability

### Requirement: Server-side calendar credentials

The system SHALL keep Google Calendar credentials out of browser-delivered code, storage, logs, caches, and agent responses.

#### Scenario: Browser requests calendar data

- **WHEN** the PWA requests events
- **THEN** the server performs the authenticated Google request without exposing credentials to the browser
