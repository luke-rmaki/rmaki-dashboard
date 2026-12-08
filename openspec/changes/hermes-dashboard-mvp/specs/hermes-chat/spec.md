## Purpose

Provides a mobile dashboard for controlling and observing the existing Hermes agent without reproducing Hermes agent behavior in the application.

## ADDED Requirements

### Requirement: Hermes conversation sessions

The system SHALL let the user create, list, open, and close Hermes conversation sessions and SHALL render durable session history when a session is opened.

#### Scenario: Resume a conversation

- **WHEN** the user opens a previously saved Hermes session
- **THEN** the dashboard displays its persisted conversation history and permits a new prompt

### Requirement: Streaming agent activity

The system SHALL stream assistant text and structured Hermes activity, including tool execution and lifecycle state, while a turn is running.

#### Scenario: Tool-assisted response

- **WHEN** Hermes uses a tool while answering a prompt
- **THEN** the dashboard shows tool activity separately from assistant response text and updates both as events arrive

### Requirement: Commands and skills

The system SHALL expose the commands and skills reported by Hermes and SHALL dispatch selected slash commands through Hermes rather than interpreting them independently.

#### Scenario: Invoke a skill command

- **WHEN** the user selects an available skill command and submits its arguments
- **THEN** the dashboard dispatches the command to Hermes and displays the resulting activity in the active session

### Requirement: Subagent visibility and control

The system SHALL display subagents associated with the active Hermes session, including their status, and SHALL expose steering or interruption controls when Hermes reports those operations as available.

#### Scenario: Observe delegated work

- **WHEN** Hermes delegates work to a subagent
- **THEN** the dashboard identifies the subagent and updates its status until completion, failure, or interruption

### Requirement: Interactive agent requests

The system SHALL present approval and clarification requests issued by Hermes and SHALL return the user's response to the corresponding pending request.

#### Scenario: Approve a requested action

- **WHEN** Hermes requests approval for an action
- **THEN** the dashboard presents the request context and sends the user's explicit choice back to Hermes

### Requirement: Recoverable connectivity

The system SHALL distinguish disconnected, reconnecting, interrupted, failed, and completed states and SHALL restore available in-flight and pending-request state after reconnecting.

#### Scenario: Reconnect during a running turn

- **WHEN** the dashboard connection drops while Hermes continues processing and later reconnects
- **THEN** the dashboard restores the current turn, pending requests, and subsequent streamed events without creating a duplicate prompt
