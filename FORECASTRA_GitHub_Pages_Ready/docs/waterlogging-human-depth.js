/* FORECASTRA · photographic human-scale water-depth reference.
 * This illustrative person is an image overlay, not a detected pedestrian.
 * The blue mask visualises the modelled depth; it is not a live observation.
 */
(() => {
  "use strict";
  const STAGE_ID = "waterloggingNative360Stage";
  const FIGURE_CLASS = "forecastra-human-depth-model";
  const FIGURE_HEIGHT_CM = 170;
  let scheduled = false;

  function getHumanImageSource() {
    const parts = window.FORECASTRA_HUMAN_IMAGE_PARTS;
    if (!Array.isArray(parts) || parts.length !== 4 || parts.some(part => typeof part !== "string" || !part.length)) return "";
    return "data:image/webp;base64," + parts.join("");
  }

  function createHumanReference(imageSource) {
    const wrap = document.createElement("div");
    wrap.className = FIGURE_CLASS;
    wrap.setAttribute("aria-hidden", "true");
    wrap.style.setProperty("--forecastra-human-mask", 'url("' + imageSource + '")');

    const person = document.createElement("img");
    person.className = "forecastra-human-depth-photo";
    person.alt = "";
    person.decoding = "async";
    person.draggable = false;
    person.src = imageSource;

    const water = document.createElement("div");
    water.className = "forecastra-human-depth-water-mask";

    const waterline = document.createElement("div");
    waterline.className = "forecastra-human-depth-waterline";

    const caption = document.createElement("div");
    caption.className = "forecastra-human-depth-caption";
    caption.append(document.createTextNode("HUMAN-SCALE REFERENCE "));
    const value = document.createElement("span");
    value.className = "forecastra-human-depth-caption-value";
    value.textContent = "MODELLED WATER DEPTH";
    caption.appendChild(value);

    wrap.append(person, water, waterline, caption);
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
      const imageSource = getHumanImageSource();
      if (!imageSource) return;
      figure = createHumanReference(imageSource);
      stage.appendChild(figure);
    }

    const depthCm = parseDepthCm();
    const sceneIsActive = stage.dataset.waterView !== "photo";
    const hasModelVisual = sceneIsActive && depthCm !== null && depthCm > 0.05;
    figure.hidden = !hasModelVisual;
    if (!hasModelVisual) return;

    const fraction = Math.max(0, Math.min(1, depthCm / FIGURE_HEIGHT_CM));
    figure.style.setProperty("--human-submerged-fraction", fraction.toFixed(4));
    figure.style.setProperty("--human-unsubmerged-top", ((1 - fraction) * 100).toFixed(2) + "%");
    figure.style.setProperty("--human-water-height", (fraction * 100).toFixed(2) + "%");

    const caption = figure.querySelector(".forecastra-human-depth-caption-value");
    if (caption) caption.textContent = depthCm.toFixed(1) + " cm model equivalent · " + (fraction * 100).toFixed(1) + "%";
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

    [
      document.getElementById("waterloggingHumanDepthValue"),
      document.getElementById(STAGE_ID),
      document.getElementById("waterloggingNative360WaterBadge")
    ].forEach(target => {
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
