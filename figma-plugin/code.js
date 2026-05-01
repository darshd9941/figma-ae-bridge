/**
 * Figma-AE Bridge — Figma Plugin
 * Extracts layer hierarchy from Figma and exports as JSON for After Effects import.
 */

figma.showUI(__html__, { width: 400, height: 500 });

// ── Main Message Handler ──────────────────────────────────────────────────────

figma.ui.onmessage = async (msg) => {
  if (msg.type === "export-selection") {
    const selection = figma.currentPage.selection;
    if (selection.length === 0) {
      figma.notify("Select at least one layer to export");
      return;
    }

    const layers = [];
    for (const node of selection) {
      layers.push(extractNode(node));
    }

    const exportData = {
      version: "1.0.0",
      name: figma.currentPage.name,
      width: figma.viewport.bounds.width,
      height: figma.viewport.bounds.height,
      layers: layers,
      timestamp: new Date().toISOString(),
    };

    figma.ui.postMessage({ type: "export-data", data: JSON.stringify(exportData, null, 2) });
    figma.notify(`Exported ${layers.length} layer(s)`);
  }

  if (msg.type === "export-all") {
    const allLayers = [];
    for (const child of figma.currentPage.children) {
      allLayers.push(extractNode(child));
    }

    const exportData = {
      version: "1.0.0",
      name: figma.currentPage.name,
      width: figma.viewport.bounds.width,
      height: figma.viewport.bounds.height,
      layers: allLayers,
      timestamp: new Date().toISOString(),
    };

    figma.ui.postMessage({ type: "export-data", data: JSON.stringify(exportData, null, 2) });
    figma.notify(`Exported ${allLayers.length} layer(s)`);
  }

  if (msg.type === "close") {
    figma.closePlugin();
  }
};

// ── Node Extraction ───────────────────────────────────────────────────────────

function extractNode(node, depth = 0) {
  const base = {
    id: node.id,
    name: node.name,
    type: node.type,
    visible: node.visible,
    locked: node.locked,
    opacity: node.opacity,
    blendMode: node.blendMode,
    x: Math.round(node.x * 100) / 100,
    y: Math.round(node.y * 100) / 100,
    width: Math.round(node.width * 100) / 100,
    height: Math.round(node.height * 100) / 100,
    rotation: node.rotation,
    depth: depth,
    children: [],
  };

  // Bounds
  if (node.absoluteBoundingBox) {
    const bb = node.absoluteBoundingBox;
    base.absoluteX = Math.round(bb.x * 100) / 100;
    base.absoluteY = Math.round(bb.y * 100) / 100;
  }

  // Fill colors
  if ("fills" in node && node.fills !== figma.mixed) {
    base.fills = node.fills
      .filter((f) => f.type === "SOLID")
      .map((f) => ({
        r: Math.round(f.color.r * 255),
        g: Math.round(f.color.g * 255),
        b: Math.round(f.color.b * 255),
        a: f.opacity,
      }));
  }

  // Stroke
  if ("strokes" in node && node.strokes !== figma.mixed) {
    base.strokes = node.strokes
      .filter((f) => f.type === "SOLID")
      .map((f) => ({
        r: Math.round(f.color.r * 255),
        g: Math.round(f.color.g * 255),
        b: Math.round(f.color.b * 255),
        a: f.opacity,
      }));
    if ("strokeWeight" in node) {
      base.strokeWeight = node.strokeWeight;
    }
  }

  // Corner radius
  if ("cornerRadius" in node) {
    base.cornerRadius = node.cornerRadius;
  }

  // Text properties
  if (node.type === "TEXT") {
    base.characters = node.characters;
    base.fontSize = node.fontSize;
    base.fontName = node.fontName;
    base.textAlignHorizontal = node.textAlignHorizontal;
    base.textAlignVertical = node.textAlignVertical;
    base.lineHeight = node.lineHeight;
    base.letterSpacing = node.letterSpacing;
    base.textCase = node.textCase;
    base.textDecoration = node.textDecoration;

    // Parse font name
    if (node.fontName && typeof node.fontName === "object") {
      base.fontFamily = node.fontName.family;
      base.fontStyle = node.fontName.style;
    }
  }

  // Auto-layout
  if ("layoutMode" in node) {
    base.layoutMode = node.layoutMode;
    base.primaryAxisSizingMode = node.primaryAxisSizingMode;
    base.counterAxisSizingMode = node.counterAxisSizingMode;
    base.paddingLeft = node.paddingLeft;
    base.paddingRight = node.paddingRight;
    base.paddingTop = node.paddingTop;
    base.paddingBottom = node.paddingBottom;
    base.itemSpacing = node.itemSpacing;
  }

  // Component instance
  if (node.type === "INSTANCE") {
    base.componentId = node.mainComponent?.id || "";
    base.componentName = node.mainComponent?.name || "";
  }

  // Effects (shadows, blurs)
  if ("effects" in node) {
    base.effects = node.effects
      .filter((e) => e.visible)
      .map((e) => ({
        type: e.type,
        color: e.color
          ? {
              r: Math.round(e.color.r * 255),
              g: Math.round(e.color.g * 255),
              b: Math.round(e.color.b * 255),
              a: e.color.a,
            }
          : null,
        offset: e.offset ? { x: e.offset.x, y: e.offset.y } : null,
        radius: e.radius,
        spread: e.spread,
      }));
  }

  // Clip content
  if ("clipsContent" in node) {
    base.clipsContent = node.clipsContent;
  }

  // Recurse children
  if ("children" in node) {
    for (const child of node.children) {
      base.children.push(extractNode(child, depth + 1));
    }
  }

  return base;
}
