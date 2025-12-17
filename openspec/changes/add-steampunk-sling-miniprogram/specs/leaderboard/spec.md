## ADDED Requirements

### Requirement: Local Leaderboard View
If the optional leaderboard is enabled without cloud connectivity, the system SHALL display the best local high score per level sourced from local storage.

#### Scenario: Show local best per level
- **WHEN** the player opens the leaderboard in local-only mode
- **THEN** the system SHALL display each level's stored high score (or placeholder when absent) without network calls

### Requirement: Cloud Leaderboard Submission
If cloud leaderboard is enabled, the system SHALL submit a score record containing userId, nickname, avatar, score, levelId, and updatedAt, subject to rate limits and score bounds.

#### Scenario: Submit bounded score
- **WHEN** a level ends and cloud leaderboard is enabled
- **THEN** the system SHALL submit the score with required fields, reject or clamp scores outside configured bounds, and enforce submission rate limits

### Requirement: Cloud Leaderboard Fetch
If cloud leaderboard is enabled, the system SHALL fetch leaderboard entries (global or time-bounded) and display them with rank, nickname, avatar, score, and levelId.

#### Scenario: Fetch and display leaderboard
- **WHEN** the player opens the leaderboard in cloud mode
- **THEN** the system SHALL request leaderboard data and render entries with rank, nickname, avatar, score, and levelId
