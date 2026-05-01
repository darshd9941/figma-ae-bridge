# Figma-AE Bridge

> Robust Figma-to-After Effects layer transfer — Figma plugin + AE CEP panel. Handles auto-layout, components, text, blend modes, and effects.

![Figma](https://img.shields.io/badge/Figma-Plugin-blue)
![After%20Effects](https://img.shields.io/badge/After%20Effects-CEP-orange)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow)
![License](https://img.shields.io/badge/License-MIT-green)

## The Problem

The Figma → After Effects workflow is broken. Existing tools (AEUX, Overlord) are buggy:
- Layer positions get offset after transfer
- Complex hierarchies break
- Text layers don't transfer correctly
- Auto-layout frames collapse
- Blend modes are lost
- Hours of manual fixing after every "transfer"

## The Solution

A two-part bridge:
1. **Figma Plugin** — extracts complete layer hierarchy as structured JSON
2. **AE Panel** — reads JSON and recreates layers with correct transforms

```bash
# Install Figma Plugin
1. Open Figma Desktop
2. Go to Plugins → Development → Import plugin from manifest
3. Select figma-plugin/manifest.json

# Install AE Panel
1. Copy ae-panel/ to: C:\Program Files\Adobe\Adobe After Effects CC 2024\Support Files\Scripts\ScriptUI Panels\
2. Restart After Effects
3. Window → Figma-AE Bridge
```

## Features

### Figma Plugin Export
- Complete layer hierarchy (nested groups, frames, components)
- Position, size, rotation, opacity
- Fill colors (solid)
- Stroke colors and weights
- Corner radius
- Text properties (font, size, alignment, color)
- Auto-layout settings
- Component instances
- Effects (drop shadows, blurs)
- Blend modes
- Visibility and lock state

### AE Panel Import
- Creates shape layers for rectangles/ellipses
- Creates text layers with formatting
- Applies position, rotation, opacity
- Applies fill and stroke colors
- Applies blend modes
- Applies drop shadow effects
- Supports "Import Selection" or "Import Entire Page"
- Optional: auto-create composition at specified dimensions

## Supported Layer Types

| Figma Type | AE Result |
|-----------|-----------|
| RECTANGLE | Shape Layer (rect) |
| ELLIPSE | Shape Layer (ellipse) |
| TEXT | Text Layer |
| FRAME | Null (group marker) |
| GROUP | Null (group marker) |
| COMPONENT | Null (group marker) |
| INSTANCE | Null (group marker) |

## Workflow

1. Design in Figma
2. Select layers to transfer
3. Run Figma plugin → Export Selection
4. JSON is copied to clipboard
5. Open AE Panel → Paste JSON → Import
6. Layers appear in your AE comp with correct positions and styles

## Limitations

- Gradient fills not yet supported (solid colors only)
- Image fills not yet supported
- Component overrides not preserved
- Boolean operations not supported
- Export is one-directional (Figma → AE only)

## Future Plans

- [ ] Bidirectional sync (AE changes → Figma)
- [ ] Gradient fill support
- [ ] Image fill export
- [ ] Component override preservation
- [ ] Auto-sync on file save
- [ ] Support for After Effects expressions

## Contributing

Contributions welcome! The Figma plugin API and AE ExtendScript API both have limitations — help expanding support is appreciated.

## License

MIT License — see [LICENSE](LICENSE) for details.
