## ADDED Requirements

### Requirement: Local Progress Schema
The system SHALL maintain local storage keyed by userProgress containing unlockedLevels (array of level ids), highScores (map levelId→number), and settings (at least sfx boolean).

#### Scenario: Initialize progress
- **WHEN** the game starts with no existing progress stored
- **THEN** the system SHALL create a default progress object with level 1 unlocked, empty highScores, and default settings

### Requirement: Unlock and Save Flow
After a successful level completion, the system SHALL update highScores with the max of existing and current score, unlock the next level if applicable, and persist progress before returning to home or retrying.

#### Scenario: Update high score on clear
- **WHEN** a level is cleared with a score higher than the stored high score for that level
- **THEN** the system SHALL store the new high score and persist progress

#### Scenario: Unlock next level
- **WHEN** a level is cleared for the first time
- **THEN** the system SHALL add the next level id to unlockedLevels (if it exists) and persist progress

### Requirement: Settings Toggle
The system SHALL allow toggling at least the sfx setting and persist it in the settings object within userProgress.

#### Scenario: Toggle sfx setting
- **WHEN** the player changes the sfx setting
- **THEN** the system SHALL update settings.sfx and persist userProgress
