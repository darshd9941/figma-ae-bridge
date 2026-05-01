/**
 * Shared type definitions for Figma-AE Bridge
 * These types are used by both the Figma plugin and AE panel
 */

/**
 * @typedef {Object} ExportData
 * @property {string} version
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {LayerData[]} layers
 * @property {string} timestamp
 */

/**
 * @typedef {Object} LayerData
 * @property {string} id
 * @property {string} name
 * @property {string} type - RECTANGLE | ELLIPSE | TEXT | FRAME | GROUP | COMPONENT | INSTANCE
 * @property {boolean} visible
 * @property {boolean} locked
 * @property {number} opacity
 * @property {string} blendMode
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 * @property {number} rotation
 * @property {number} depth
 * @property {Fill[]} fills
 * @property {Stroke[]} strokes
 * @property {number} strokeWeight
 * @property {number} cornerRadius
 * @property {TextData} text
 * @property {AutoLayoutData} autoLayout
 * @property {Effect[]} effects
 * @property {LayerData[]} children
 */

// Export for documentation purposes
if (typeof module !== "undefined") {
  module.exports = {};
}
