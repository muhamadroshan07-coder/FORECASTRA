/* FORECASTRA · Waterlogging AR depth HUD
 * The HUD reads existing app values; it does not create or alter measurements.
 * A human-scale waterline is drawn only when the selected point has an eligible
 * calibration and mapped road geometry. Other model outputs remain water-equivalent
 * estimates and are labelled as such.
 */
(() => {
  "use strict";
  const STAGE_ID = "waterloggingNative360Stage";
  const HUD_CLASS = "waterlogging-ar-hud";
  let queued = false;

  function readText(id) {
    const node = document.getElementById(id);
    return node ? String(node.textContent || "").replace(/\s+/g, " ").trim() : "";
  }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  function createHud() {
    const hud = document.createElement("div");
    hud.className = HUD_CLASS;
    hud.setAttribute("aria-label", "Flood visualization context overlay");
    hud.innerHTML =
      '<div class="waterlogging-ar-topline">' +
        '<div class="waterlogging-ar-location">' +
          '<span class="waterlogging-ar-pin" aria-hidden="true">⌖</span>' +
          '<div class="waterlogging-ar-location-copy"><strong data-ar-location>Selected location</strong><small data-ar-coordinates>LOCATION CONTEXT</small></div>' +
        '</div>' +
        '<div class="waterlogging-ar-metrics" aria-live="polite">' +
          '<div class="waterlogging-ar-metric"><span>Rainfall total</span><strong data-ar-rainfall>—</strong><small>Selected model window</small></div>' +
          '<div class="waterlogging-ar-metric"><span>Water equivalent</span><strong data-ar-water>—</strong><small>Not a street gauge</small></div>' +
          '<div class="waterlogging-ar-evidence-state" data-ar-evidence>Model estimate only — not a survey</div>' +
        '</div>' +
      '</div>' +
      '<div class="waterlogging-ar-depth-layer" data-ar-depth-layer>' +
        '<div class="waterlogging-ar-ruler" aria-label="Human-height reference ruler">' +
          '<span class="waterlogging-ar-ruler-label top">1.7 m</span>' +
          '<span class="waterlogging-ar-ruler-label mid-high">1.2 m</span>' +
          '<span class="waterlogging-ar-ruler-label mid">0.9 m</span>' +
          '<span class="waterlogging-ar-ruler-label low">0.45 m</span>' +
          '<span class="waterlogging-ar-ruler-label bottom">0 m</span>' +
          '<div class="waterlogging-ar-level-marker" data-ar-level-marker hidden></div>' +
          '<div class="waterlogging-ar-callout" data-ar-callout><span data-ar-callout-label>AI water-equivalent estimate</span><small>Verify using field measurements</small></div>' +
        '</div>' +
      '</div>' +
      '<aside class="waterlogging-ar-human-card" data-ar-human-card aria-label="Human-scale depth guide">' +
        '<div class="waterlogging-ar-card-head"><strong>HUMAN-SCALE DEPTH GUIDE</strong><span class="waterlogging-ar-info" title="A generic height reference, not a person detected in the street image.">i</span></div>' +
        '<div class="waterlogging-ar-human-body">' +
          '<svg class="waterlogging-ar-human-svg" viewBox="0 0 100 250" aria-hidden="true">' +
            '<circle class="human-outline" cx="50" cy="17" r="12"></circle>' +
            '<path class="human-outline" d="M39 31 Q50 26 61 31 L68 45 Q77 49 80 67 L88 114 Q90 124 82 127 Q76 128 72 117 L66 89 L67 139 L72 224 Q73 236 63 237 L53 157 L45 237 Q35 238 35 226 L36 139 L34 89 L28 117 Q24 128 17 126 Q10 123 13 114 L20 67 Q23 49 32 45 Z"></path>' +
            '<path class="human-wire" d="M31 51 Q50 61 69 51 M23 70 L77 70 M31 94 L69 94 M36 139 L66 139 M41 158 L59 158 M44 190 L56 190 M50 31 L50 139 M33 60 L25 115 M67 60 L75 115 M42 151 L39 225 M58 151 L61 225"></path>' +
            '<circle class="human-joint" cx="50" cy="17" r="2"></circle><circle class="human-joint" cx="50" cy="70" r="2"></circle><circle class="human-joint" cx="50" cy="94" r="2"></circle><circle class="human-joint" cx="50" cy="139" r="2"></circle><circle class="human-joint" cx="50" cy="224" r="2"></circle>' +
          '</svg>' +
          '<div class="waterlogging-ar-human-ticks">' +
            '<span>1.70 m · Head</span><span>1.20 m · Chest</span><span>0.90 m · Waist</span><span>0.45 m · Knee</span><span>0.05 m · Ankle</span>' +
            '<div class="waterlogging-ar-human-waterline" data-ar-human-waterline hidden></div>' +
          '</div>' +
        '</div>' +
        '<p class="waterlogging-ar-human-state" data-ar-human-state>No calibrated point depth</p>' +
        '<small class="waterlogging-ar-human-note">Generic 170 cm reference only. It is not a person, survey, or safety assessment.</small>' +
      '</aside>' +
      '<div class="waterlogging-ar-photo-note" data-ar-photo-note>Street imagery is shown as an unmodified reference. FORECASTRA does not paint modelled water onto a real 360° photo.</div>' +
      '<div class="waterlogging-ar-bottom">' +
        '<div class="waterlogging-ar-safety"><span class="waterlogging-ar-shield" aria-hidden="true">◇</span><span>AI-assisted visualization · check official advisories and avoid entering floodwater.</span></div>' +
        '<div class="waterlogging-ar-controls">DRAG TO LOOK AROUND · SCROLL TO ZOOM</div>' +
      '</div>';
    return hud;
  }

  function parseMillimetres(value) {
    const match = String(value || "").match(/(-?\d+(?:\.\d+)?)\s*mm/i);
    if (!match) return null;
    const number = Number(match[1]);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }

  function updateHud(stage, hud) {
    const area = readText("waterloggingSelectedArea") || "Selected location";
    const coordinates = readText("topCoordinates");
    const rainfall = readText("waterloggingRainfallTotal") || "—";
    const badge = document.getElementById("waterloggingNative360WaterBadge");
    const heading = badge?.querySelector("strong")?.textContent?.trim() || "";
    const value = badge?.querySelector("[data-native-water-depth]")?.textContent?.trim() || "—";
    const explanation = badge?.querySelector("[data-native-water-label]")?.textContent?.trim() || "";
    const calibrated = heading.startsWith("CALIBRATED POINT DEPTH");
    const millimetres = calibrated ? parseMillimetres(value) : null;
    const centimetres = millimetres === null ? null : millimetres / 10;
    const fraction = centimetres === null ? 0 : Math.max(0, Math.min(1, centimetres / 170));
    const photoMode = stage.dataset.waterView === "photo";

    setText(hud.querySelector("[data-ar-location]"), area);
    setText(hud.querySelector("[data-ar-coordinates]"), coordinates ? coordinates + " · SELECTED POINT" : "SELECTED LOCATION");
    setText(hud.querySelector("[data-ar-rainfall]"), rainfall);
    setText(hud.querySelector("[data-ar-water]"), value);
    setText(hud.querySelector("[data-ar-evidence]"), calibrated
      ? "Point-specific fit · schematic visualization, not a street-wide survey"
      : "Model estimate only — not a survey");
    setText(hud.querySelector("[data-ar-callout-label]"), calibrated
      ? "Point-specific depth fit"
      : "AI water-equivalent estimate");
    const calloutSmall = hud.querySelector("[data-ar-callout] small");
    setText(calloutSmall, calibrated ? "Schematic only · verify on site" : "Verify using field measurements");
    const marker = hud.querySelector("[data-ar-level-marker]");
    const humanLine = hud.querySelector("[data-ar-human-waterline]");
    const humanState = hud.querySelector("[data-ar-human-state]");
    const layer = hud.querySelector("[data-ar-depth-layer]");
    const humanCard = hud.querySelector("[data-ar-human-card]");
    const photoNote = hud.querySelector("[data-ar-photo-note]");

    if (marker) {
      marker.hidden = !calibrated || millimetres === null;
      marker.style.bottom = (fraction * 100).toFixed(2) + "%";
    }
    if (humanLine) {
      humanLine.hidden = !calibrated || millimetres === null;
      humanLine.style.bottom = (fraction * 100).toFixed(2) + "%";
    }
    setText(humanState, calibrated && centimetres !== null
      ? "Point fit: " + centimetres.toFixed(1) + " cm · schematic"
      : "No calibrated point depth");
    if (layer) layer.hidden = photoMode;
    if (humanCard) humanCard.hidden = photoMode;
    if (photoNote) photoNote.hidden = !photoMode;
    if (photoMode) {
      setText(hud.querySelector("[data-ar-evidence]"), "Reference photo only · no water overlay is applied");
    } else if (!calibrated && explanation) {
      setText(hud.querySelector("[data-ar-human-state]"), "Guide only · no field calibration");
    }
    stage.classList.add("waterlogging-ar-hud-enhanced");
  }

  function ensureHud() {
    const stage = document.getElementById(STAGE_ID);
    if (!stage) return;
    let hud = stage.querySelector("." + HUD_CLASS);
    if (!hud) {
      hud = createHud();
      stage.appendChild(hud);
    }
    updateHud(stage, hud);
  }

  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      ensureHud();
    });
  }

  function start() {
    const root = document.getElementById("pageView") || document.body;
    const observer = new MutationObserver(records => {
      const relevant = records.some(record => {
        const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        return !target?.closest?.("." + HUD_CLASS);
      });
      if (relevant) schedule();
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "data-water-view"] });
    ensureHud();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
