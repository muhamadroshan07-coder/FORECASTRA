/* FORECASTRA · Additional 360° imagery providers
 * Adds optional provider discovery without changing the flood model or backend.
 * Mapillary, KartaView and Panoramax remain the primary in-app catalogues.
 */
(() => {
  "use strict";
  const PANEL_ID = "waterloggingAdditional360Sources";
  const COMMONS_ID = "waterloggingCommons360Results";
  let commonsRequest = 0;

  const styles = [
    "#" + PANEL_ID + "{margin-top:14px;padding:16px;border:1px solid var(--line,rgba(130,170,200,.18));border-radius:14px;background:var(--card,rgba(10,25,42,.72))}",
    "#" + PANEL_ID + " summary{cursor:pointer;font-weight:700;color:var(--text,#eaf5ff)}",
    "#" + PANEL_ID + " .extra-360-intro{margin:8px 0 12px;color:var(--muted,#93a8bb);font-size:.82rem;line-height:1.5}",
    "#" + PANEL_ID + " .extra-360-primary{font-size:.75rem;color:var(--accent,#43c6e4);letter-spacing:.04em;font-weight:700}",
    "#" + PANEL_ID + " .extra-360-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}",
    "#" + PANEL_ID + " .extra-360-card{display:flex;flex-direction:column;gap:6px;padding:11px;border:1px solid var(--line,rgba(130,170,200,.18));border-radius:10px;background:var(--card-soft,rgba(110,150,180,.06));min-width:0}",
    "#" + PANEL_ID + " .extra-360-card strong{font-size:.82rem;color:var(--text,#eaf5ff)}",
    "#" + PANEL_ID + " .extra-360-card span{font-size:.74rem;line-height:1.45;color:var(--muted,#93a8bb)}",
    "#" + PANEL_ID + " .extra-360-card a{font-size:.76rem;color:var(--accent,#43c6e4);font-weight:700;text-decoration:none}",
    "#" + PANEL_ID + " .extra-360-card a:hover{text-decoration:underline}",
    "#" + PANEL_ID + " .extra-360-tools{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}",
    "#" + PANEL_ID + " .extra-360-tools button{border:1px solid var(--line,rgba(130,170,200,.2));border-radius:8px;padding:8px 10px;background:var(--card-soft,rgba(110,150,180,.08));color:var(--text,#eaf5ff);cursor:pointer;font:inherit;font-size:.76rem}",
    "#" + PANEL_ID + " .extra-360-tools button:disabled{opacity:.55;cursor:wait}",
    "#" + PANEL_ID + " .commons-360-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-top:10px}",
    "#" + PANEL_ID + " .commons-360-item{overflow:hidden;border:1px solid var(--line,rgba(130,170,200,.18));border-radius:10px;background:var(--card-soft,rgba(110,150,180,.06))}",
    "#" + PANEL_ID + " .commons-360-item img{display:block;width:100%;height:116px;object-fit:cover;background:#0b1725}",
    "#" + PANEL_ID + " .commons-360-item div{padding:9px}",
    "#" + PANEL_ID + " .commons-360-item strong{display:block;font-size:.75rem;line-height:1.35}",
    "#" + PANEL_ID + " .commons-360-item small{display:block;margin-top:5px;font-size:.68rem;color:var(--muted,#93a8bb);line-height:1.4}",
    "#" + PANEL_ID + " .commons-360-item a{display:inline-block;margin-top:7px;font-size:.72rem;color:var(--accent,#43c6e4);font-weight:700}",
    "#" + PANEL_ID + " .commons-360-status{margin-top:9px;color:var(--muted,#93a8bb);font-size:.76rem;line-height:1.45}",
    "#" + PANEL_ID + " .extra-360-caveat{margin:12px 0 0;padding-top:10px;border-top:1px solid var(--line,rgba(130,170,200,.16));font-size:.72rem;color:var(--muted,#93a8bb);line-height:1.5}"
  ].join("");

  function addStyles() {
    if (document.getElementById("forecastra-extra-360-styles")) return;
    const style = document.createElement("style");
    style.id = "forecastra-extra-360-styles";
    style.textContent = styles;
    document.head.appendChild(style);
  }

  function readSelectedCoordinates() {
    const text = document.getElementById("topCoordinates")?.textContent || "";
    const matches = text.match(/-?\d+(?:\.\d+)?/g);
    if (!matches || matches.length < 2) return null;
    const lat = Number(matches[0]), lon = Number(matches[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return { lat, lon };
  }

  function googleStreetViewUrl(coords) {
    const url = new URL("https://www.google.com/maps/@");
    url.searchParams.set("api", "1");
    url.searchParams.set("map_action", "pano");
    url.searchParams.set("viewpoint", coords.lat.toFixed(6) + "," + coords.lon.toFixed(6));
    return url.toString();
  }

  function addCard(grid, title, description, href, label) {
    const card = document.createElement("article");
    card.className = "extra-360-card";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const copy = document.createElement("span");
    copy.textContent = description;
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label || "Open provider";
    card.append(heading, copy, link);
    grid.appendChild(card);
    return link;
  }

  function makePanel() {
    const explorer = document.querySelector(".waterlogging-capture-explorer");
    if (!explorer || document.getElementById(PANEL_ID)) return;
    addStyles();

    const section = document.createElement("section");
    section.id = PANEL_ID;
    section.innerHTML =
      '<details open>' +
        '<summary>More 360° imagery sources</summary>' +
        '<p class="extra-360-intro">FORECASTRA automatically searches Mapillary, KartaView and Panoramax above. These additional services may offer more street panoramas or location-tagged wide images; each has different coverage, licensing and access rules.</p>' +
        '<div class="extra-360-primary">ADDITIONAL PROVIDERS</div>' +
        '<div class="extra-360-grid" id="extra360ProviderGrid"></div>' +
        '<div class="extra-360-tools"><button type="button" id="searchCommons360">Search nearby Wikimedia Commons panoramas</button></div>' +
        '<div class="commons-360-status" id="waterloggingCommons360Status" role="status" aria-live="polite">Optional: search geotagged Commons files within 5 km of the selected coordinates. Only wide 2:1 candidates are shown; verify that each is a full 360° panorama.</div>' +
        '<div class="commons-360-list" id="' + COMMONS_ID + '"></div>' +
        '<p class="extra-360-caveat">Provider coverage is not uniform. Mappls RealView developer embedding is access-controlled and paid; Mapilio, OpenTrailView and Trek View are separate websites and are not queried by FORECASTRA. Wikimedia Commons results are possible panorama candidates based on image dimensions, not certified full-sphere captures. A street panorama is not a live flood observation.</p>' +
      '</details>';

    const inventory = document.getElementById("waterloggingCaptureInventoryList");
    if (inventory && inventory.parentElement === explorer) inventory.insertAdjacentElement("afterend", section);
    else explorer.appendChild(section);

    const grid = document.getElementById("extra360ProviderGrid");
    if (!grid) return;
    const coords = readSelectedCoordinates();
    addCard(grid, "Google Street View", "Interactive 360° panoramas where Google has coverage. Opens the currently selected point when coordinates are available.", coords ? googleStreetViewUrl(coords) : "https://www.google.com/maps", "Open selected location");
    addCard(grid, "Mappls RealView", "India-focused panoramic street imagery. The developer embed requires provider access and a paid entitlement.", "https://www.mappls.com/realview", "Open Mappls RealView");
    addCard(grid, "Mapilio", "Community street-level imagery, including captures made with 360° cameras. Coverage and public access vary.", "https://www.mapilio.com/", "Explore Mapilio");
    addCard(grid, "OpenTrailView", "Open 360° panoramas for trails and paths. Coverage may be limited outside its contributing regions.", "https://www.opentrailview.org/", "Explore trail panoramas");
    addCard(grid, "Trek View", "Community-captured 360° outdoor and travel imagery. Not a guaranteed source for local streets.", "https://www.trekview.org/", "Explore Trek View");
    addCard(grid, "Wikimedia Commons", "Geotagged public files; the nearby search below filters for wide 2:1 image candidates.", "https://commons.wikimedia.org/wiki/Commons:Search_by_location", "Browse location-tagged files");

    document.getElementById("searchCommons360")?.addEventListener("click", searchCommonsPanoramas);
    refreshDynamicLinks();
  }

  function refreshDynamicLinks() {
    const coords = readSelectedCoordinates();
    const panel = document.getElementById(PANEL_ID);
    if (!coords || !panel) return;
    const google = [...panel.querySelectorAll("a")].find(a => a.textContent === "Open selected location");
    if (google) google.href = googleStreetViewUrl(coords);
  }

  function plainText(value) {
    return String(value || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  }

  async function searchCommonsPanoramas() {
    const status = document.getElementById("waterloggingCommons360Status");
    const list = document.getElementById(COMMONS_ID);
    const button = document.getElementById("searchCommons360");
    const coords = readSelectedCoordinates();
    if (!status || !list || !button) return;
    if (!coords) {
      status.textContent = "Select a valid location in FORECASTRA before searching nearby files.";
      return;
    }
    const requestId = ++commonsRequest;
    button.disabled = true;
    list.replaceChildren();
    status.textContent = "Searching Wikimedia Commons for geotagged wide images within 5 km…";
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "geosearch",
        ggscoord: coords.lat + "|" + coords.lon,
        ggsradius: "5000",
        ggsnamespace: "6",
        ggsprimary: "all",
        ggslimit: "50",
        prop: "imageinfo",
        iiprop: "url|size|extmetadata",
        iiurlwidth: "520",
        format: "json",
        origin: "*"
      });
      const response = await fetch("https://commons.wikimedia.org/w/api.php?" + params.toString(), {
        mode: "cors",
        credentials: "omit",
        headers: { Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Wikimedia Commons returned HTTP " + response.status + ".");
      const payload = await response.json();
      if (requestId !== commonsRequest) return;
      const pages = Object.values(payload?.query?.pages || {});
      const candidates = pages.map(page => {
        const info = page?.imageinfo?.[0];
        if (!info) return null;
        const width = Number(info.width), height = Number(info.height);
        const ratio = width / height;
        if (!Number.isFinite(ratio) || ratio < 1.95 || ratio > 2.05 || width < 1200 || height < 500) return null;
        const meta = info.extmetadata || {};
        return {
          title: page.title || "Untitled image",
          thumbnail: info.thumburl || info.url,
          pageUrl: info.descriptionurl || ("https://commons.wikimedia.org/wiki/" + encodeURIComponent(page.title || "").replace(/%20/g, "_")),
          width, height,
          license: plainText(meta.LicenseShortName?.value) || "License not specified in result",
          artist: plainText(meta.Artist?.value)
        };
      }).filter(Boolean).slice(0, 18);

      status.textContent = candidates.length
        ? candidates.length + " wide 2:1 file candidate(s) found near the selected point. These may be equirectangular panoramas, but dimensions alone cannot certify a full 360° capture."
        : "No wide 2:1 geotagged images were returned within 5 km. This does not prove that no other 360° imagery exists.";
      candidates.forEach(candidate => {
        const item = document.createElement("article");
        item.className = "commons-360-item";
        const image = document.createElement("img");
        image.loading = "lazy";
        image.src = candidate.thumbnail;
        image.alt = candidate.title;
        const body = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = candidate.title;
        const details = document.createElement("small");
        const attribution = [candidate.license, candidate.artist].filter(Boolean).join(" · ");
        details.textContent = candidate.width + " × " + candidate.height + " · " + (attribution || "Attribution details may be incomplete");
        const link = document.createElement("a");
        link.href = candidate.pageUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open original file";
        body.append(title, details, link);
        item.append(image, body);
        list.appendChild(item);
      });
    } catch (error) {
      if (requestId !== commonsRequest) return;
      status.textContent = "Commons search could not complete: " + (error?.message || "network error") + ". The Mapillary, KartaView and Panoramax searches remain available above.";
    } finally {
      if (requestId === commonsRequest) button.disabled = false;
    }
  }

  function start() {
    const root = document.getElementById("pageView") || document.body;
    const observer = new MutationObserver(() => {
      makePanel();
      refreshDynamicLinks();
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    makePanel();
    refreshDynamicLinks();

    const coordinates = document.getElementById("topCoordinates");
    if (coordinates) {
      const coordinateObserver = new MutationObserver(refreshDynamicLinks);
      coordinateObserver.observe(coordinates, { childList: true, subtree: true, characterData: true });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();