/* FORECASTRA · Human-height water reference
 * This is a screen-space scale guide, not image recognition and not a
 * measurement of water around a real person. Reads the displayed model
 * equivalent from app.js; does not change or recompute the flood model.
 */
(() => {
  "use strict";
  const STAGE_ID = "waterloggingNative360Stage";
  const FIGURE_CLASS = "forecastra-human-depth-model";
  const FIGURE_HEIGHT_CM = 170;
  const FIGURE_FOOT_Y = 506;
  const FIGURE_TOP_Y = 30;
  const SVG_HEIGHT = 520;
  const WATER_LINE_ID = "forecastraHumanWaterLine";
  const WATER_FILL_ID = "forecastraHumanWaterFill";
  let scheduled = false;

  function createHumanReference() {
    const wrap = document.createElement("div");
    wrap.className = FIGURE_CLASS;
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML =
      '<svg viewBox="0 0 180 520" preserveAspectRatio="xMidYMax meet" focusable="false">' +
      '<defs>' +
        '<linearGradient id="fh-person-fill" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#b9efff" stop-opacity=".76"/><stop offset=".34" stop-color="#e6f9ff" stop-opacity=".94"/><stop offset=".68" stop-color="#73c6ec" stop-opacity=".86"/><stop offset="1" stop-color="#d5f5ff" stop-opacity=".7"/>' +
        '</linearGradient>' +
        '<linearGradient id="fh-water-fill" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#e4fbff" stop-opacity=".82"/><stop offset=".08" stop-color="#61dfff" stop-opacity=".72"/><stop offset=".55" stop-color="#159bdc" stop-opacity=".76"/><stop offset="1" stop-color="#075c9d" stop-opacity=".82"/>' +
        '</linearGradient>' +
        '<linearGradient id="fh-jacket" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#153f5d"/><stop offset=".46" stop-color="#357b9d"/><stop offset="1" stop-color="#123550"/>' +
        '</linearGradient>' +
        '<linearGradient id="fh-trousers" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#152c43"/><stop offset=".5" stop-color="#38617b"/><stop offset="1" stop-color="#14283e"/>' +
        '</linearGradient>' +
        '<linearGradient id="fh-skin" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#a5d9eb"/><stop offset=".5" stop-color="#e5f7fb"/><stop offset="1" stop-color="#82bfd8"/>' +
        '</linearGradient>' +
        '<clipPath id="fh-human-clip">' +
          '<circle cx="90" cy="49" r="25"/>' +
          '<path d="M77 75 L103 75 L106 91 C124 94 136 107 142 128 L158 194 C161 207 154 217 144 218 C135 219 129 211 125 198 L113 160 L119 253 C120 266 114 275 105 280 L116 466 C117 481 108 488 99 483 L89 331 L79 483 C70 488 61 481 63 466 L75 280 C65 275 60 266 61 253 L67 160 L55 198 C51 211 45 219 36 218 C26 217 19 207 22 194 L38 128 C44 107 56 94 74 91 Z"/>' +
          '<path d="M65 274 L88 276 L85 478 C84 493 75 499 67 491 C62 486 61 477 62 466 Z"/>' +
          '<path d="M92 276 L115 274 L118 466 C119 477 117 486 112 491 C104 499 95 493 94 478 Z"/>' +
        '</clipPath>' +
      '</defs>' +
      '<ellipse class="fh-model-ground" cx="90" cy="505" rx="55" ry="9"/>' +
      '<g class="fh-person-outline">' +
        '<circle cx="90" cy="49" r="25" fill="url(#fh-skin)"/>' +
        '<path d="M77 75 L103 75 L106 91 C124 94 136 107 142 128 L158 194 C161 207 154 217 144 218 C135 219 129 211 125 198 L113 160 L119 253 C120 266 114 275 105 280 L116 466 C117 481 108 488 99 483 L89 331 L79 483 C70 488 61 481 63 466 L75 280 C65 275 60 266 61 253 L67 160 L55 198 C51 211 45 219 36 218 C26 217 19 207 22 194 L38 128 C44 107 56 94 74 91 Z" fill="url(#fh-jacket)"/>' +
        '<path d="M65 274 L88 276 L85 478 C84 493 75 499 67 491 C62 486 61 477 62 466 Z" fill="url(#fh-trousers)"/>' +
        '<path d="M92 276 L115 274 L118 466 C119 477 117 486 112 491 C104 499 95 493 94 478 Z" fill="url(#fh-trousers)"/>' +
        '<path d="M66 483 Q75 489 85 478 L84 496 Q75 504 58 503 Q55 496 66 483Z" fill="#bcecff"/>' +
        '<path d="M96 478 Q107 489 116 483 Q127 496 123 503 Q106 504 96 496Z" fill="#bcecff"/>' +
      '</g>' +
      '<g class="fh-human-detail">' +
        '<path d="M66 43 Q64 20 88 19 Q111 18 115 42 L110 34 Q103 27 92 30 Q80 26 70 40 Z" fill="#173047" stroke="#9bd9ed" stroke-width="1.2"/>' +
        '<path d="M72 48 Q78 44 84 48 M96 48 Q102 44 108 48" fill="none" stroke="#24465e" stroke-width="2.2" stroke-linecap="round"/>' +
        '<ellipse cx="79" cy="53" rx="2.2" ry="2.8" fill="#102b42"/><ellipse cx="101" cy="53" rx="2.2" ry="2.8" fill="#102b42"/>' +
        '<path d="M90 54 L87 64 L92 65 M82 72 Q90 77 98 72" fill="none" stroke="#5d91a8" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M73 94 L89 108 L106 94 L101 87 L90 96 L78 87 Z" fill="#bcecff" stroke="#e4faff" stroke-width="1.1"/>' +
        '<path d="M90 98 L90 271 M75 113 L84 150 M105 113 L96 150" fill="none" stroke="#a6dced" stroke-width="1.4" opacity=".7"/>' +
        '<path d="M74 112 L64 174 M106 112 L116 174" fill="none" stroke="#8ccbe1" stroke-width="1.3" opacity=".65"/>' +
        '<path d="M63 280 L88 285 L86 468 M92 285 L116 280 L116 468" fill="none" stroke="#8dbbd0" stroke-width="1.2" opacity=".5"/>' +
        '<path d="M90 105 L90 260" stroke="#d5f5ff" stroke-width="1" opacity=".5"/>' +
      '</g>' +
      '<g class="fh-person-highlight">' +
        '<path d="M74 96 Q90 103 106 96 L108 245"/><path d="M45 144 L33 194 M135 144 L147 194"/><path d="M77 296 L73 448 M103 296 L108 448"/><path d="M89 104 L89 258"/>' +
      '</g>' +
      '<g clip-path="url(#fh-human-clip)">' +
        '<rect id="' + WATER_FILL_ID + '" class="fh-water-fill" x="0" y="' + FIGURE_FOOT_Y + '" width="180" height="0"/>' +
        '<path id="' + WATER_LINE_ID + '" class="fh-water-line" d="M17 506 Q42 502 67 506 T117 506 T163 506"/>' +
        '<path id="forecastraHumanWaterRipple" class="fh-water-ripple" d="M31 506 Q48 503 64 506 M113 506 Q132 503 149 506"/>' +
      '</g>' +
      '<path d="M90 24 C79 24 70 31 67 42" fill="none" stroke="rgba(255,255,255,.62)" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>' +
      '<div class="forecastra-human-depth-caption">HUMAN SCALE <span id="forecastraHumanDepthCaption">MODELLED WATER DEPTH</span></div>';
    return wrap;
  }

  function parseDepthCm() {
    const value = document.getElementById("waterloggingHumanDepthValue");
    const badgeLabel = document.querySelector("#waterloggingNative360WaterBadge [data-native-water-label]");
    const modelLabel = badgeLabel ? badgeLabel.textContent : "";
    if (!value || /choose forecast|no estimate|waiting for model/i.test(modelLabel)) return null;
    const match = value.textContent.match(/(-?\d+(?:\.\d+)?)/);
    if (!match) return null;
    const depth = Number(match[1]);
    return Number.isFinite(depth) ? Math.max(0, depth) : null;
  }

  function updateFigure() {
    const stage = document.getElementById(STAGE_ID);
    if (!stage) return;
    let figure = stage.querySelector("." + FIGURE_CLASS);
    if (!figure) {
      figure = createHumanReference();
      stage.appendChild(figure);
    }
    const depthCm = parseDepthCm();
    const sceneIsActive = stage.dataset.waterView !== "photo";
    const hasModelVisual = sceneIsActive && depthCm !== null && depthCm > 0.05;
    figure.hidden = !hasModelVisual;
    if (!hasModelVisual) return;

    const fraction = Math.max(0, Math.min(1, depthCm / FIGURE_HEIGHT_CM));
    const waterY = FIGURE_FOOT_Y - fraction * (FIGURE_FOOT_Y - FIGURE_TOP_Y);
    const fill = figure.querySelector("#" + WATER_FILL_ID);
    const line = figure.querySelector("#" + WATER_LINE_ID);
    const ripple = figure.querySelector("#forecastraHumanWaterRipple");
    if (fill) {
      fill.setAttribute("y", waterY.toFixed(2));
      fill.setAttribute("height", Math.max(0, SVG_HEIGHT - waterY).toFixed(2));
    }
    const wave = "M17 " + waterY.toFixed(2) + " Q42 " + (waterY-3).toFixed(2) + " 67 " + waterY.toFixed(2) + " T117 " + waterY.toFixed(2) + " T163 " + waterY.toFixed(2);
    if (line) line.setAttribute("d", wave);
    if (ripple) {
      const rippleY = Math.min(FIGURE_FOOT_Y, waterY + 8);
      ripple.setAttribute("d", "M31 " + rippleY.toFixed(2) + " Q48 " + (rippleY-2).toFixed(2) + " 64 " + rippleY.toFixed(2) + " M113 " + rippleY.toFixed(2) + " Q132 " + (rippleY-2).toFixed(2) + " 149 " + rippleY.toFixed(2));
    }

    const caption = figure.querySelector("#forecastraHumanDepthCaption");
    if (caption) {
      const percentage = (fraction * 100).toFixed(1);
      caption.textContent = depthCm.toFixed(2) + " cm eq. · " + percentage + "%";
    }
  }

  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updateFigure();
    });
  }

  function start() {
    const root = document.getElementById("pageView") || document.body;
    const rootObserver = new MutationObserver(records => {
      if (records.some(record => !record.target.closest?.("." + FIGURE_CLASS))) scheduleUpdate();
    });
    rootObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    const observerTargets = [
      document.getElementById("waterloggingHumanDepthValue"),
      document.getElementById(STAGE_ID),
      document.getElementById("waterloggingNative360WaterBadge")
    ];
    observerTargets.forEach(target => {
      if (!target) return;
      const observer = new MutationObserver(scheduleUpdate);
      const isStage = target.id === STAGE_ID;
      observer.observe(target, isStage
        ? { attributes: true, attributeFilter: ["hidden", "data-water-view"] }
        : { childList: true, characterData: true, subtree: true });
    });
    scheduleUpdate();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();