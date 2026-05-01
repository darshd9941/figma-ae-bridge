/**
 * Figma-AE Bridge — After Effects Panel
 * Imports Figma layer JSON and recreates layers in After Effects.
 *
 * Usage: Paste the JSON exported from the Figma plugin and click "Import".
 */

// ── UI Panel ──────────────────────────────────────────────────────────────────

var scriptName = "Figma-AE Bridge";
var scriptVersion = "1.0.0";

function buildUI(thisObj) {
  var win = thisObj instanceof Panel
    ? thisObj
    : new Window("palette", scriptName, undefined, { resizeable: true });

  win.orientation = "column";
  win.alignChildren = ["fill", "top"];

  // Header
  var headerGroup = win.add("group");
  headerGroup.alignment = ["fill", "top"];
  headerGroup.add("statictext", undefined, "Figma-AE Bridge v" + scriptVersion);

  // JSON input
  var inputLabel = win.add("statictext", undefined, "Paste Figma JSON:");
  var jsonInput = win.add("edittext", undefined, "", { multiline: true, scrolling: true });
  jsonInput.preferredSize = [360, 200];

  // Options
  var optGroup = win.add("group");
  optGroup.alignment = ["fill", "top"];
  var createCompCB = optGroup.add("checkbox", undefined, "Create Composition");
  createCompCB.value = true;
  var compWidthInput = optGroup.add("edittext", undefined, "1920");
  compWidthInput.preferredSize = [60, 24];
  optGroup.add("statictext", undefined, "x");
  var compHeightInput = optGroup.add("edittext", undefined, "1080");
  compHeightInput.preferredSize = [60, 24];

  // Buttons
  var btnGroup = win.add("group");
  btnGroup.alignment = ["fill", "top"];
  var importBtn = btnGroup.add("button", undefined, "Import Layers");
  var clearBtn = btnGroup.add("button", undefined, "Clear");

  // Status
  var statusText = win.add("statictext", undefined, "Ready");
  statusText.alignment = ["fill", "top"];

  // Events
  importBtn.onClick = function () {
    var json = jsonInput.text;
    if (!json || json.length < 10) {
      statusText.text = "Error: Paste Figma JSON first";
      return;
    }

    try {
      var data = JSON.parse(json);
      var createComp = createCompCB.value;
      var compW = parseInt(compWidthInput.text) || 1920;
      var compH = parseInt(compHeightInput.text) || 1080;

      statusText.text = "Importing...";
      var result = importLayers(data, createComp, compW, compH);
      statusText.text = result;
    } catch (e) {
      statusText.text = "Error: " + e.toString();
    }
  };

  clearBtn.onClick = function () {
    jsonInput.text = "";
    statusText.text = "Cleared";
  };

  win.layout.layout(true);
  return win;
}

// ── Import Engine ─────────────────────────────────────────────────────────────

function importLayers(data, createComp, compW, compH) {
  app.beginUndoGroup("Figma-AE Bridge Import");

  try {
    var comp;
    if (createComp) {
      comp = app.project.items.addComp(
        data.name || "Figma Import",
        compW,
        compH,
        1,
        30, // 30fps
        30  // 30 seconds
      );
    } else {
      comp = app.project.activeItem;
      if (!comp || !(comp instanceof CompItem)) {
        return "Error: No active composition";
      }
    }

    var layerCount = 0;
    var layers = data.layers || [];

    for (var i = layers.length - 1; i >= 0; i--) {
      var result = createLayerFromData(comp, layers[i], compW, compH);
      if (result) layerCount++;
    }

    return "Imported " + layerCount + " layer(s) into " + comp.name;
  } catch (e) {
    return "Error: " + e.toString();
  } finally {
    app.endUndoGroup();
  }
}

function createLayerFromData(comp, layerData, compW, compH) {
  var layer;

  switch (layerData.type) {
    case "RECTANGLE":
      layer = createShapeLayer(comp, layerData, "rectangle");
      break;
    case "ELLIPSE":
      layer = createShapeLayer(comp, layerData, "ellipse");
      break;
    case "TEXT":
      layer = createTextLayer(comp, layerData);
      break;
    case "FRAME":
    case "GROUP":
    case "COMPONENT":
    case "INSTANCE":
      layer = createGroupLayer(comp, layerData, compW, compH);
      break;
    default:
      layer = createShapeLayer(comp, layerData, "rectangle");
      break;
  }

  if (!layer) return null;

  // Apply common properties
  applyCommonProperties(layer, layerData, compW, compH);

  // Recurse children
  if (layerData.children && layerData.children.length > 0) {
    for (var i = layerData.children.length - 1; i >= 0; i--) {
      createLayerFromData(comp, layerData.children[i], compW, compH);
    }
  }

  return layer;
}

// ── Layer Creators ────────────────────────────────────────────────────────────

function createShapeLayer(comp, data, shapeType) {
  var layer = comp.layers.addShape();
  layer.name = data.name;

  var contents = layer.property("Contents");
  var shapeGroup = contents.addProperty("ADBE Vector Group");
  shapeGroup.name = data.name;

  var shape;
  if (shapeType === "ellipse") {
    shape = shapeGroup.property("Contents").addProperty("ADBE Vector Shape - Ellipse");
  } else {
    shape = shapeGroup.property("Contents").addProperty("ADBE Vector Shape - Rect");
  }

  // Set size
  var size = [data.width || 100, data.height || 100];
  if (shape.property("Size")) {
    shape.property("Size").setValue(size);
  }

  // Corner radius
  if (data.cornerRadius && shape.property("ADBE Vector Rect Roundness")) {
    shape.property("ADBE Vector Rect Roundness").setValue(data.cornerRadius);
  }

  // Fill
  if (data.fills && data.fills.length > 0) {
    var fill = shapeGroup.property("Contents").addProperty("ADBE Vector Graphic - Fill");
    var c = data.fills[0];
    fill.property("Color").setValue([c.r / 255, c.g / 255, c.b / 255]);
    fill.property("Opacity").setValue((c.a || 1) * 100);
  }

  // Stroke
  if (data.strokes && data.strokes.length > 0) {
    var stroke = shapeGroup.property("Contents").addProperty("ADBE Vector Graphic - Stroke");
    var sc = data.strokes[0];
    stroke.property("Color").setValue([sc.r / 255, sc.g / 255, sc.b / 255]);
    stroke.property("Stroke Width").setValue(data.strokeWeight || 1);
  }

  return layer;
}

function createTextLayer(comp, data) {
  var layer = comp.layers.addText(data.characters || "Text");
  layer.name = data.name;

  var textProp = layer.property("Source Text");
  var textDocument = textProp.value;

  // Font
  if (data.fontFamily) {
    textDocument.font = data.fontFamily;
  }

  // Size
  if (data.fontSize) {
    textDocument.fontSize = data.fontSize;
  }

  // Color
  if (data.fills && data.fills.length > 0) {
    var fc = data.fills[0];
    textDocument.fillColor = [fc.r / 255, fc.g / 255, fc.b / 255];
  }

  // Alignment
  if (data.textAlignHorizontal) {
    var alignMap = { LEFT: 1, CENTER: 2, RIGHT: 3, JUSTIFIED: 4 };
    textDocument.justification = alignMap[data.textAlignHorizontal] || 1;
  }

  textProp.setValue(textDocument);
  return layer;
}

function createGroupLayer(comp, data, compW, compH) {
  // For groups/frames, create a null and parent children
  var layer = comp.layers.addNull();
  layer.name = data.name + " [Group]";
  layer.enabled = false; // Hidden null as group marker
  return layer;
}

// ── Common Properties ─────────────────────────────────────────────────────────

function applyCommonProperties(layer, data, compW, compH) {
  // Position (center-based from Figma's top-left)
  if (data.x !== undefined && data.y !== undefined) {
    var posX = data.x + (data.width || 0) / 2;
    var posY = data.y + (data.height || 0) / 2;
    layer.property("Position").setValue([posX, posY]);
  }

  // Scale
  if (data.width && data.height) {
    // Scale is relative to source size, use 100% for imported layers
  }

  // Rotation
  if (data.rotation) {
    layer.property("Rotation").setValue(data.rotation);
  }

  // Opacity
  if (data.opacity !== undefined) {
    layer.property("Opacity").setValue(data.opacity * 100);
  }

  // Visibility
  if (data.visible === false) {
    layer.enabled = false;
  }

  // Locked
  if (data.locked) {
    layer.locked = true;
  }

  // Blend mode
  if (data.blendMode) {
    var blendMap = {
      NORMAL: BlendingModes.NORMAL,
      MULTIPLY: BlendingModes.MULTIPLY,
      SCREEN: BlendingModes.SCREEN,
      OVERLAY: BlendingModes.OVERLAY,
      "COLOR-DODGE": BlendingModes.CLASSIC_COLOR_DODGE,
      "COLOR-BURN": BlendingModes.CLASSIC_COLOR_BURN,
      "HARD-LIGHT": BlendingModes.HARD_LIGHT,
      "SOFT-LIGHT": BlendingModes.SOFT_LIGHT,
      "DIFFERENCE": BlendingModes.DIFFERENCE,
      "EXCLUSION": BlendingModes.EXCLUSION,
    };
    if (blendMap[data.blendMode]) {
      layer.property("Mode").setValue(blendMap[data.blendMode]);
    }
  }

  // Effects
  if (data.effects && data.effects.length > 0) {
    for (var i = 0; i < data.effects.length; i++) {
      var eff = data.effects[i];
      if (eff.type === "DROP_SHADOW" && eff.color) {
        var shadow = layer.property("Effects").addProperty("ADBE Drop Shadow");
        shadow.property("Color").setValue([eff.color.r / 255, eff.color.g / 255, eff.color.b / 255]);
        shadow.property("Opacity").setValue((eff.color.a || 1) * 100);
        if (eff.offset) {
          shadow.property("Direction").setValue(
            Math.atan2(eff.offset.y, eff.offset.x) * (180 / Math.PI)
          );
        }
        if (eff.radius) {
          shadow.property("Softness").setValue(eff.radius);
        }
      }
    }
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────

var myPanel = buildUI(this);
if (myPanel instanceof Window) {
  myPanel.center();
  myPanel.show();
}
