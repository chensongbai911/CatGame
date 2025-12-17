## ADDED Requirements

### Requirement: Slingshot Input and Launch
The game SHALL support drag-to-aim slingshot input on the game canvas, converting touch start/move/end into a launch vector and spawning a projectile while decrementing available ammo.

#### Scenario: Launch a shot
- **WHEN** the player drags from the anchor point, releases, and has ammo remaining
- **THEN** the system SHALL compute the launch vector from drag delta, spawn a projectile with that velocity, and decrement ammo by one

#### Scenario: Prevent launch without ammo
- **WHEN** the player attempts to launch with zero ammo
- **THEN** no projectile is spawned and ammo remains at zero

### Requirement: Physics Step and Collision
The game SHALL advance physics at a fixed or capped timestep with gravity, floor collision, and circle-to-rectangle collision using bounce and friction coefficients within stable bounds.

#### Scenario: Floor collision
- **WHEN** a projectile or target intersects the floor plane during a physics step
- **THEN** the system SHALL resolve penetration, apply bounce and friction, and continue simulation without tunneling

#### Scenario: Target collision
- **WHEN** a moving projectile contacts a rectangular target
- **THEN** the system SHALL resolve the collision, update velocities with bounce/friction, and retain simulation stability

### Requirement: Destroy Rule and Level Completion
The game SHALL mark a target as destroyed when it reaches or passes a configured ground/threshold height (or equivalent destruction rule) and evaluate win/lose conditions based on destroyed-count or score targets.

#### Scenario: Win by destroy count
- **WHEN** destroyed targets reach or exceed the level's destroy-count goal
- **THEN** the system SHALL mark the level as completed with success

#### Scenario: Lose when ammo spent without goal
- **WHEN** ammo is depleted and destroy/score goals are not met
- **THEN** the system SHALL mark the level as failed

### Requirement: Scoring
The game SHALL award points per destroyed target (default +50) and award a bonus per unused ammo on successful completion (default +10 each) while accumulating a level score.

#### Scenario: Score accumulation
- **WHEN** a target is destroyed
- **THEN** the system SHALL add the per-destroy score to the level total

#### Scenario: Bonus on clear
- **WHEN** the player clears the level with remaining ammo
- **THEN** the system SHALL add the ammo bonus for each unused shot to the level total

### Requirement: Settlement and Retry
The game SHALL present a settlement overlay on win or loss showing outcome and score, with actions to retry the level or return to home, and SHALL prevent further launches while settled.

#### Scenario: Show settlement overlay
- **WHEN** the level ends in win or loss
- **THEN** the system SHALL display the settlement overlay with outcome and score and disable further launch input until the player retries or exits
