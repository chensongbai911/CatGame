## ADDED Requirements

### Requirement: Share Card Parameters
If sharing is enabled, the system SHALL generate a share card with title text and include levelId and optional targetScore parameters for deep-linking challenges.

#### Scenario: Share current level
- **WHEN** the player triggers share from a level
- **THEN** the system SHALL produce a share card that includes the current levelId and optional targetScore in its parameters

### Requirement: Deep Link Handling
If sharing is enabled, the system SHALL parse incoming share parameters on entry (e.g., levelId, targetScore) and navigate from home to the target level in the game page.

#### Scenario: Enter via share link
- **WHEN** the app is opened via a share card containing levelId (and optional targetScore)
- **THEN** the system SHALL parse the parameters, set the target level context, and navigate to the game page for that level
