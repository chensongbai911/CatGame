## ADDED Requirements

### Requirement: Logical Resolution Fit
The renderer SHALL use a 1280x720 logical coordinate system, compute a scale factor as the minimum of viewport ratios, and apply offset to center the canvas (letterbox or crop), using the same transform for rendering and input mapping.

#### Scenario: Apply fit transform
- **WHEN** the game initializes or the viewport changes
- **THEN** the system SHALL compute scale=min(viewW/1280, viewH/720), derive offsets, apply the transform for drawing, and store values for touch-to-logic conversion

#### Scenario: Map touch to logic space
- **WHEN** a touch event occurs on the canvas
- **THEN** the system SHALL convert screen coordinates to logical coordinates using the stored scale and offsets, ensuring gameplay logic aligns with rendering

### Requirement: Render Layers and Performance
The renderer SHALL separate low-frequency background/decor from per-frame dynamic actors, allowing caching of static visuals and redrawing dynamic objects each frame to meet target performance.

#### Scenario: Cache background decor
- **WHEN** background or gear decorations are present
- **THEN** the system SHALL render or cache them in a low-frequency layer or offscreen buffer to minimize per-frame cost

#### Scenario: Draw dynamic frame
- **WHEN** a frame is rendered during gameplay
- **THEN** the system SHALL draw dynamic actors (projectiles, targets), HUD overlays (ammo, score, goals), and aim guides using the logical transform

### Requirement: Aim Guide Rendering
While the player is dragging to aim, the renderer SHALL display an aim line or guide reflecting the current drag vector.

#### Scenario: Show aim guide during drag
- **WHEN** the player is in an active drag before launch
- **THEN** the system SHALL render an aim guide that updates as the drag vector changes
