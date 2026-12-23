// SPDX-License-Identifier: MIT
(function (root) {
  "use strict";

  const UM_PER_INCH = 25400;
  const UM_PER_MM = 1000;

  function invalid(field, requirement) {
    const error = new RangeError(field + " must be " + requirement + ".");
    error.field = field;
    throw error;
  }

  // Never coerce booleans, null, arrays, or objects into measurements.
  function decimalText(value) {
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return typeof value === "string" ? value : "";
  }

  function positiveInteger(value, field, maximum) {
    const text = decimalText(value);
    if (!/^[1-9][0-9]*$/.test(text) || Number(text) > maximum) {
      invalid(field, "an integer from 1 to " + maximum);
    }
    return Number(text);
  }

  function micrometres(value) {
    const text = decimalText(value);
    const rule = "between 0.001 and 10000 mm with at most three decimal places";
    if (!/^(?:0|[1-9][0-9]{0,4})(?:\.[0-9]{1,3})?$/.test(text)) {
      invalid("printMm", rule);
    }
    // Parse the decimal digits directly so a binary rounding error cannot
    // move a measurement across a one-pixel threshold.
    const [whole, fraction = ""] = text.split(".");
    const um = Number(whole) * UM_PER_MM + Number(fraction.padEnd(3, "0"));
    if (um < 1 || um > 10000 * UM_PER_MM) invalid("printMm", rule);
    return um;
  }

  /** Check raster resolution at a given print width, preserving aspect ratio. */
  function check(widthPx, heightPx, printMm, targetPpi) {
    const width = positiveInteger(widthPx, "widthPx", 1000000);
    const height = positiveInteger(heightPx, "heightPx", 1000000);
    const widthUm = micrometres(printMm);
    const target = positiveInteger(targetPpi, "targetPpi", 10000);

    // Every product fits in a safe integer. Compare before dividing and
    // round up only the minimum count of whole pixels.
    const available = width * UM_PER_INCH;
    const required = widthUm * target;
    const minWidthPx = Math.ceil(required / UM_PER_INCH);
    return {
      ppi: available / widthUm,
      minWidthPx,
      maxWidthMm: available / (target * UM_PER_MM),
      printHeightMm: (height * widthUm) / (width * UM_PER_MM),
      missingPx: Math.max(0, minWidthPx - width),
      pass: available >= required
    };
  }

  const api = Object.freeze({ check });
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  } else {
    root.FigureFit = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
