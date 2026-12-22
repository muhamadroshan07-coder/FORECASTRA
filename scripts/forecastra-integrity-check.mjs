import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import {
  buildOwnerUsage,
  getResponseDepthPolicy,
  selectUsageKeyHash,
  shouldConsumeDailyQuota
} from '../FORECASTRA_GitHub_Pages_Ready/supabase/functions/forecastra-ai/policy.js';

const root = new URL('../FORECASTRA_GitHub_Pages_Ready/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const html = read('docs/index.html');
const app = read('docs/app.js');
const css = read('docs/styles.css');
const waterDepthCss = read('docs/waterlogging-human-depth.css');
const waterModelSource = read('docs/waterlogging-model.js');
const config = read('docs/config.js');
const ai = read('supabase/functions/forecastra-ai/index.ts');
const weatherSources = read('supabase/functions/forecastra-weather-sources/index.ts');
const visualCrossing = read('supabase/functions/forecastra-visual-crossing/index.ts');
const readiness = read('DATA_SOURCE_READINESS.md');
const ownerPreviewMigration = read('supabase/migrations/20261210160328_forecastra_workspace_owner_preview_allowlist.sql');
const quotaRefundMigration = read('supabase/migrations/20261215062300_forecastra_daily_quota_refund_uses_charge_date.sql');

assert.doesNotMatch(html, /id="simpleNavigationToggle"/, 'redundant bottom Student Plus navigation toggle must stay removed');
assert.equal((html.match(/advanced-nav-group/g) || []).length, 3, 'three remaining specialist navigation groups should be collapsible');
assert.match(html, /data-page="Overview"/, 'the everyday navigation must include Overview');
for (const page of ['Weather','Rainfall','Flood Intelligence','Waterlogging &amp; Stagnant Water','Cyclone Tracking','Ocean &amp; Tsunami','Disaster Monitoring','Notification','Research AI','Plans &amp; Access','Settings']) {
  assert.ok(html.includes('data-page="' + page + '"'), 'everyday navigation is missing ' + page);
}
for (const page of ['Thermal Satellite','Ensemble Forecasting','Weather Station Network','Flood Inundation Mapping','Landslide Susceptibility Screening','Multi-Hazard Interaction','Forecast Validation Centre','Infrastructure Intelligence','Environmental Digital Twin','What-If Scenario Lab','Interactive Timeline','Scientific Reports','Research Projects']) {
  assert.ok(html.includes('data-page="' + page + '"'), 'Student Plus navigation is missing ' + page);
}
assert.doesNotMatch(html, /data-page="API Management"/, 'API management must remain out of the public navigation');
assert.match(html, /data-page="Global Intelligence"/, 'Global Intelligence must be visible in Free navigation');
assert.match(html, /data-page="3D Earth"/, '3D Earth must be visible in Free navigation');
for (const page of ['Climate Analytics','Historical Explorer','Event Intelligence','Weather Radar','River Intelligence','Traffic Impact']) assert.match(html,new RegExp('data-page="'+page+'"'),'Free navigation must expose '+page);
const publicNav=html.slice(html.indexOf('<nav class="nav-scroll"'),html.indexOf('class="nav-group advanced-nav-group"'));
for (const page of ['Global Intelligence','3D Earth','Climate Analytics','Historical Explorer','Event Intelligence','Weather Radar','River Intelligence','Traffic Impact']) assert.ok(publicNav.includes('data-page="'+page+'"'),page+' must appear before the Student Plus groups');
assert.match(html, /data-page="College Workspace"/, 'institutional workspace must remain available in the hidden specialist navigation');
assert.match(html, /data-page="Research Projects" data-plan-tier="student-plus"/, 'Student Research Workspace must be identified as Student Plus');
assert.match(app, /forecastraSimpleNavigationV2/, 'new users must start with the compact everyday navigation by default');
assert.match(app, /class="weather-hero"/, 'Overview must retain its weather-first hero');
assert.match(app, /overview-forecast-section/, 'Overview must retain the seven-day forecast strip');
assert.doesNotMatch(app, /overview-evidence-grid/, 'Overview must keep the earlier uncluttered layout');
assert.match(app, /function weatherInsightsMarkup/, 'Overview, Weather and Rainfall must have a defined forecast-insights renderer');
assert.match(app, /weather-insights-grid/, 'forecast insights must render a responsive plain-language summary grid');
assert.match(app, /if\(id==='overviewWindChart'\)\{[\s\S]*?return;[\s\S]*?\}/, 'the compact Overview wind sparkline must not inject a long explanation panel into the weather hero');
assert.match(app, /collectInterconnectedResearchEvidence/, 'Research AI must collect relevant module evidence');
assert.match(app, /interconnectedModuleEvidence/, 'Research AI context must include cross-module evidence');
assert.match(app, /nearbyRiverEvidence/, 'river evidence must be retrievable for relevant questions');
assert.match(app, /nearbyInfrastructureEvidence/, 'infrastructure evidence must be retrievable for relevant questions');
assert.match(app, /visualCrossingHistory/, 'historical Visual Crossing evidence must be requestable by Research AI');
assert.match(ai, /consume_forecastra_ai_limit/, 'public AI endpoint must retain durable rate limiting');
assert.match(ai, /REQUEST_TOO_LARGE/, 'public AI endpoint must return a clear structured oversized-request error');
assert.match(ai, /declaredLength > 48_000/, 'public AI endpoint must reject oversized declared bodies before buffering');
assert.match(weatherSources, /WEATHERAPI_KEY/, 'WeatherAPI cross-check must remain server-side');
assert.match(weatherSources, /OPENWEATHER_API_KEY/, 'OpenWeather cross-check must remain server-side');
assert.match(visualCrossing, /VISUAL_CROSSING_KEY/, 'Visual Crossing API key must remain server-side');
assert.match(readiness, /Flood prediction validation remains NOT EVALUATED/, 'readiness must not imply flood-model validation');
assert.match(css, /body\.simple-navigation \.advanced-nav-group/, 'simple mode must hide specialist navigation groups');
assert.match(html, /data-page="Plans &amp; Access"/, 'the subscription plans page must be reachable from navigation');
const pageScriptTags = html.split('\n').filter((line) => line.includes('<script') && line.includes('</script>'));
const pageScriptTag = (filename) => pageScriptTags.find((tag) => tag.includes(`./${filename}?`)) || '';
const waterModelScriptTag = pageScriptTag('waterlogging-model.js');
const appScriptTag = pageScriptTag('app.js');
assert.ok(waterModelScriptTag, 'index.html must load the standalone rainfall water-balance model');
assert.ok(appScriptTag, 'index.html must load the FORECASTRA application');
for (const [label, tag] of [['rainfall model', waterModelScriptTag], ['application', appScriptTag]]) {
  const source = tag.split('src="')[1]?.split('"')[0] || '';
  assert.ok(source, `${label} script must have a source URL`);
  assert.ok(new URL(source, 'https://forecastra.invalid/').searchParams.get('v')?.trim(), `${label} script must have a non-empty cache version`);
  assert.ok(tag.includes('defer'), `${label} script must be deferred`);
}
assert.ok(html.indexOf(waterModelScriptTag) < html.indexOf(appScriptTag), 'the rainfall model must load before the application');

assert.match(app, /id="waterloggingNative360Canvas"/, 'the area explorer must expose its native WebGL panorama canvas');
assert.match(app, /function native360BuildSphere\(/, 'the viewer must render an equirectangular image on a spherical mesh');
assert.match(app, /function native360OpenPanoramaDB\(/, 'the viewer must provide browser-local panorama storage');
assert.match(app, /indexedDB\.open\('forecastra-local-360',1\)/, 'local panoramas must be stored in IndexedDB');
assert.match(app, /function native360SavePanorama\(/, 'the viewer must save panoramas by selected coordinates');
assert.match(app, /function loadStoredNative360Panorama\(/, 'the viewer must restore the panorama for the selected coordinates');
assert.match(app, /Math\.abs\(ratio-2\)>.08/, 'the viewer must reject images that are not full-sphere 2:1 equirectangular panoramas');
assert.match(app, /waterloggingNative360Upload/, 'the area page must provide an add-panorama action');
assert.match(app, /waterloggingNative360Fullscreen/, 'the local panorama viewer must support fullscreen');
assert.doesNotMatch(app, /loadGoogleMapsJavaScript|loadGoogleStreetView|StreetViewPanorama|googleMapsJavaScriptApiKey/, 'the 360 photo viewer must not depend on Google Maps or Street View');
assert.match(css, /\.waterlogging-native360-empty/, 'the empty state must explain that a local photo is needed');
assert.doesNotMatch(html, /pannellum/, 'the 360 renderer must not load a third-party panorama viewer library');
assert.match(config, /mapillaryAccessToken:\s*'MLY\|[0-9]+\|[a-f0-9]+'/i, 'a browser-visible Mapillary client token must be configured for MapillaryJS');
assert.match(app, /function fetchMapillary360Photos\(/, 'the viewer must query Mapillary public street imagery');
assert.match(app, /const isPanorama=image=>image\?\.is_pano===true/, 'Mapillary results must be filtered to panoramic captures only');
assert.match(app, /function loadMapillary360Panorama\(/, 'the viewer must render Mapillary panoramas through MapillaryJS');
assert.match(app, /new library\.Viewer\(\{accessToken:token,container,imageId:null,trackResize:true\}\)/, 'MapillaryJS must receive the client token and selected image ID navigation');
assert.match(app, /bboxParams=new URLSearchParams\(/, 'Mapillary must retry using a bounded area query when its radius result has no panorama');
assert.match(app, /is_pano:'true'/, 'the Mapillary area retry must filter for panorama captures at the API');
assert.match(app, /async function loadPublic360Panorama\(/, 'public 360 search must try Mapillary and then fall back to KartaView');
assert.match(app, /function fetchKartaView360Photos\(/, 'the viewer must search public street imagery for 360-degree captures');
assert.match(app, /fieldOfView:'360'/, 'the public imagery request must ask for 360-degree captures');
assert.match(app, /projection:'SPHERE'/, 'the public imagery request must filter spherical captures at the API');
assert.match(app, /waterlogging360CaptureSelect/, 'the viewer must allow browsing every returned KartaView panorama');
assert.match(app, /function kartaViewIsFullSphere\(/, 'the viewer must verify spherical projection and full 360-degree field of view');
assert.match(app, /\['SPHERE','SPHERICAL','EQUIRECTANGULAR'\]/, 'only spherical or equirectangular imagery may be opened');
assert.match(app, /api\.kartaview\.org\/2\.0\/photo\//, 'the viewer must use the documented public KartaView imagery API');
assert.match(app, /async function fetchPanoramax360Photos\(/, 'the capture explorer must query the Panoramax federated 360 catalogue');
assert.match(app, /place_distance:'0-5000'/, 'Panoramax nearby search must be bounded to the selected 5 km area');
assert.match(app, /filter:'field_of_view = 360'/, 'Panoramax nearby search must request full 360-degree captures only');
assert.ok(app.includes('https://api.panoramax.xyz/api/search'), 'Panoramax search must use the public federated catalogue API');
assert.match(app, /pic_type=equirectangular/, 'the nationwide Panoramax map must filter to equirectangular 360-degree imagery');
assert.match(app, /waterloggingIndiaPanoramaxFrame/, 'Waterlogging must embed a nationwide 360-degree coverage map');
assert.match(app, /waterloggingCaptureProviderStats/, 'the capture explorer must report provider-specific capture results');
assert.match(app, /openPanoramaxCaptureFromInventory\(/, 'Panoramax capture records must open in the interactive viewer');
assert.match(app, /function openGoogleMaps360ForSelectedLocation\(/, 'the viewer must provide a no-key Google Maps Street View fallback');
assert.match(app, /forecastra-home-location-v1/, 'the Home location must be saved privately in browser storage');
assert.match(app, /function initializePrivateHomeFromUrl\(/, 'a one-time activation link must initialize private Home data');
assert.match(app, /function loadPrivateHomeStreetView\(/, 'a saved Home 360 panorama must be restored in the area viewer');
assert.match(app, /waterloggingHomeStreetViewFrame/, 'the viewer must provide the private Home panorama frame');
assert.match(app, /async function loadKartaView360Panorama\(/, 'public spherical captures must load into the native viewer');
assert.match(app, /async function renderNative360PanoramaBlob\(/, 'the native viewer must texture actual panorama image files on its sphere');
assert.doesNotMatch(app, /9w_ALFNZdJH7Wl9tjwXoRQ|13\.03852276631962|80\.15020902198489/, 'the private Home panorama ID and exact coordinates must not be committed to public source');
assert.match(app, /location: \{name:'Chennai, Tamil Nadu, India',lat:13\.0827,lon:80\.2707\}/, 'the public default must remain city-level without a hardcoded Home panorama');
assert.doesNotMatch(app, /9w_ALFNZdJH7Wl9tjwXoRQ|13\\.03852276631962|80\\.15020902198489/, 'private Home panorama IDs and exact coordinates must not be committed to app.js');
assert.match(app, /state\.location=\{name:privateHome\.name,lat:privateHome\.lat,lon:privateHome\.lon\}/, 'the saved Home point must become the initial selected area when present');

assert.match(app, /map_action/, 'the no-key fallback must open the Maps URLs panorama action');
assert.match(app, /id="waterloggingNative360GoogleMaps"/, 'the area viewer must expose an external 360-degree street-view action');
assert.match(app, /id="waterloggingNative360FindOnline"/, 'the area viewer must expose a public 360-degree coverage search');
assert.doesNotMatch(app, /porurAreaPhotoArchiveMarkup|chennai3DArchiveMarkup|Porur Bypass Metro Station|Phoenix MarketCity_Chennai_Art/, 'the 360-degree viewer must not show ordinary photo galleries as panorama content');
assert.match(css, /\.waterlogging-native360-source/, 'the viewer must show provider and distance attribution for public panoramas');
assert.match(html, /accountAccessButton/, 'the top bar must expose Google sign in and sign out');
assert.doesNotMatch(html, /id="accessBanner"|LIMITED ACCESS|Student Plus · 5 advanced modules/, 'the persistent access upsell banner must remain removed');
assert.match(app, /function native360Perspective\(/, 'the native camera must use a perspective projection');
assert.match(app, /function native360Draw\(/, 'the WebGL scene must render in the page canvas');
assert.match(app, /function destroyWaterloggingNative360\(/, 'the renderer must be cleaned up on navigation');
assert.ok(app.includes('FREE_DAILY_LIMITS'), 'Free fair-use daily limits must be defined');
assert.ok(app.includes("consumeFreeDailyLimit('locationSearches'"), 'location searches must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('historicalQueries'"), 'historical archive queries must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('datasetUploads'"), 'dataset/report uploads must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('reportExports'"), 'report exports must be daily limited');
assert.ok(app.includes('data-waterlogging-view="360"'), 'the native local 360° photo view must be selectable inside the area explorer');
assert.ok(app.includes("new Set(['Ensemble Forecasting','Flood Inundation Mapping','Multi-Hazard Interaction','Environmental Digital Twin','Research Projects','Infrastructure Intelligence','What-If Scenario Lab','Interactive Timeline','Scientific Reports','College Workspace'])"), 'all ten advanced modules must be Plus gated');
assert.match(app, /responseDepth/, 'Research AI must expose selectable response depth');
assert.match(app, /function compactAIContextValue\(/, 'Research AI must compact loaded environmental context before transport');
assert.match(app, /function compactAIContextForRequest\(/, 'Research AI must fit environmental context within a UTF-8 byte budget');
assert.match(app, /function prepareAIRequestBody\(/, 'all Research AI callers must receive a bounded request body');
assert.match(app, /slice\(-4\)[\s\S]*?aiUtf8Trim\(message\.content,450\)/, 'the browser must send only four compact history messages, matching the backend limit');
assert.match(app, /AI_REQUEST_MAX_BYTES = 40_000/, 'the browser must stay safely below the 48 KB edge-function limit');
assert.doesNotMatch(app, /waterloggingAIDepthAssessment|id="waterloggingAIDepthAssessment"/, 'the area page must not render an AI depth-assessment action or click handler');
assert.match(app, /function waterloggingRainfallModelMarkup\(\)/, 'the area page must show rainfall scenario controls');
assert.match(app, /function runWaterloggingRainfallModel\(\)/, 'rainfall scenarios must calculate water rise directly');
assert.match(app, /id="waterloggingAIResult"/, 'the waterlogging page must render an AI water-depth interpretation panel');
assert.match(app, /function runWaterloggingAIAnalysis\(/, 'the AI water-depth panel must call Research AI with the calculated model facts');
assert.match(app, /function updateWaterloggingAIDepthPanel\(/, 'the water-depth panel must compute drainage sensitivity from the deterministic model');
assert.match(app, /id="waterloggingInitialDepth"/, 'the water-balance scenario must allow existing surface water at the start');
assert.match(app, /selectedFinalWaterEquivalentDepthMm/, 'AI water-depth context must use the calculated numeric depth without replacing it');

assert.match(app, /id="waterloggingNative360WaterOverlay"/, 'the legacy screen-space water overlay container must remain available but hidden');
assert.match(app, /id="waterloggingWaterOverlayToggle"/, 'the user must be able to turn the road-water scenario on and off');
assert.match(app, /function native360SceneMesh\(data,center,options=\{\}\)/, 'the local 3D road mesh must accept scenario water settings');
assert.match(app, /waterVisualSignature/, 'changes to the water scenario must rebuild the road-water mesh');
assert.match(app, /aAlpha/, 'the native 3D renderer must support translucent water surfaces');
assert.match(app, /waterloggingHumanDepthGuide/, 'the human-height comparison must be independent of the old panorama overlay');
assert.match(app, /road-aligned water scenario/i, 'the control must describe the mapped-road water preview');
assert.match(css, /\.waterlogging-native360-water-overlay::before/, 'legacy overlay styling must remain safely scoped');
assert.match(waterDepthCss, /\.waterlogging-native360-water-overlay,\s*\.waterlogging-native360-water-overlay::before,\s*\.waterlogging-native360-water-overlay::after\{\s*display:none!important;/, 'the old square screen-space overlay must be disabled');
assert.ok(!app.includes('perspective-shaped illustration placed over the roadway area'), 'the outdated fixed-footprint explanation must be removed');
assert.ok(!app.includes('--water-ripple-opacity'), 'the old flat overlay ripple controls must not be used');

assert.match(app, /waterloggingRainModeFallback/, 'rainfall mode state must remain explicit');
assert.match(app, /Missing forecast data must never become a made-up rainfall estimate/, 'an incomplete forecast must not create a fabricated rainfall scenario');
assert.match(app, /Choose “Try a rainfall scenario”/, 'users must be prompted to choose a custom scenario when forecast data is incomplete');
assert.doesNotMatch(app, /Illustrative custom rainfall fallback/, 'missing forecast data must not be silently converted into custom rainfall');
assert.match(app, /Array\.isArray\(hourly\.precipitation\)\?hourly\.precipitation/, 'the water-balance model must prefer total hourly precipitation when available');
assert.match(app, /function syncWaterloggingRainModeUI\(/, 'rainfall mode selection must remain synchronised after a page redraw');
assert.match(app, /try\{native360EnsureRenderer\(\);\}catch\(error\)/, 'a 360-degree renderer failure must not block rainfall-depth controls');
assert.match(app, /dataLimits:/, 'AI water-depth context must disclose missing local hydraulic evidence');

assert.match(app, /state\.weather\?\.hourly/, 'the simulator must use the selected location hourly forecast');
assert.match(app, /waterloggingPondedDepthMm/, 'the calculated standing-water depth must drive the panorama overlay');
assert.match(app, /id="waterloggingNative360WaterBadge"/, 'the calculated water depth must be visible beside the local panorama');
assert.match(app, /MODELLED WATER EQUIVALENT/, 'the in-scene water badge must label the result as a water-equivalent calculation');
assert.match(app, /saved in this browser for/, 'the app must confirm when a local 360° photo has been saved');
assert.match(css, /\.waterlogging-rain-model/, 'rainfall model controls and metrics must be styled');
assert.match(css, /\.waterlogging-native360-water-badge/, 'the native 360 viewer must show the calculated water estimate');
assert.match(waterModelSource, /function simulateRainfallWaterLevel/, 'the standalone water-balance model must expose its calculation');
const waterModelContext = {};
runInNewContext(waterModelSource, waterModelContext);
const simulateWater = waterModelContext.FORECASTRA_WATER_MODEL.simulateRainfallWaterLevel;
const gentleRain = simulateWater({rainfallByHourMm:[0.7,0.7,0.7,0.7],durationHours:4,runoffCoefficient:0.65,drainageCapacityMmPerHour:0.1});
assert.equal(gentleRain.rainfallTotalMm,2.8,'four hours at 0.7 mm/hour must total 2.8 mm rainfall');
assert.ok(Math.abs(gentleRain.finalWaterDepthMm-1.42)<1e-9,'runoff and drainage must be calculated hour by hour');
const intenseRain = simulateWater({rainfallByHourMm:[175,175,175,175],durationHours:4,runoffCoefficient:0.9,drainageCapacityMmPerHour:5});
assert.equal(intenseRain.rainfallTotalMm,700,'175 mm/hour for four hours must total 700 mm rainfall');
assert.equal(intenseRain.runoffGeneratedMm,630,'high-runoff surface must apply its runoff coefficient');
assert.equal(intenseRain.drainageRemovedMm,20,'four hourly drainage steps must be applied');
assert.equal(intenseRain.finalWaterDepthMm,610,'the model must return the remaining water-equivalent depth');
assert.equal(intenseRain.finalWaterEquivalentDepthMm,610,'the explicit water-equivalent field must match the legacy field');
assert.equal(intenseRain.modelType,'uniform_surface_water_balance_screening','the model must disclose its screening-model type');
assert.ok(Math.abs(intenseRain.balanceResidualMm)<1e-9,'the total water balance must close');
const startingPond = simulateWater({rainfallByHourMm:[0,0],durationHours:2,runoffCoefficient:0.65,infiltrationCapacityMmPerHour:5,drainageCapacityMmPerHour:1,initialWaterDepthMm:8});
assert.equal(startingPond.initialWaterDepthMm,8,'the scenario must preserve the user-provided starting water depth');
assert.equal(startingPond.finalWaterDepthMm,6,'hourly drainage must reduce pre-existing water depth transparently');

assert.match(ai, /userClient\.auth\.getUser\(bearerToken\)/, 'the AI service must verify optional signed-in account identities');
assert.match(ai, /has_forecastra_owner_preview/, 'the AI service must verify owner access through the private Google allowlist');
assert.match(ai, /forecastra-account:/, 'signed-in users must receive account-based daily quota buckets');
assert.match(ai, /unlimitedOwnerUsage/, 'the allowlisted owner account must bypass daily AI and graph limits');
assert.match(ai, /RESPONSE DETAIL SETTING/, 'the AI service must receive and enforce a response detail setting');
assert.match(app, /function renderDisasterEvents\(\)/, 'Disaster Monitoring must render source-located event pins and cards');
assert.match(app, /function renderDisasterOfficialAlerts\(\)/, 'Disaster Monitoring must render official bulletins separately');
assert.match(app, /state.pushServerSubscribed=true/, 'phone notification registration must sync server status to browser UI');
assert.match(app, /heatwave/, 'push subscriptions must include the expanded hazard categories');
assert.match(css, /\.waterlogging-panorama-panel/, 'area explorer must style the Street View panorama');
assert.match(css, /\.disaster-event-card/, 'Disaster Monitoring must style readable event cards');
assert.match(app, /function plansPage\(\)/, 'subscription plans page must exist');
assert.match(app, /'Plans & Access': plansPage/, 'subscription plans page must be registered for routing');
assert.match(app, /₹499 \/ year · proposed/, 'student pricing must remain explicitly provisional');
assert.match(app, /₹15,000–₹25,000 \/ year · proposed/, 'institution pricing must remain explicitly provisional');
assert.match(css, /\.plans-tier-grid/, 'subscription plans must have responsive card styling');
assert.match(app, /function researchProjectsPage\(\)/, 'Student Plus workspace must be implemented');
assert.match(app, /function saveStudentResearchProject\(event\)/, 'student research projects must be saveable');
assert.match(app, /function compareStudentResearchProjects\(\)/, 'student workspace must compare saved evidence snapshots');
assert.match(app, /function printableResearchProject\(project\)/, 'student workspace must create printable research reports');
assert.match(app, /async function importStudentResearchBackup\(file\)/, 'student workspace must import project backups');
assert.match(app, /function collegeWorkspacePage\(\)/, 'College workspace must be implemented');
assert.match(app, /async function importCollegeStudentProjects\(files\)/, 'College workspace must import student project exports');
assert.match(app, /async function importCollegeWorkspaceBackup\(file\)/, 'College workspace must restore its exported backup');
assert.match(app, /data-college-report/, 'College workspace must export project reports');
assert.match(app, /id="chooseCollegeBackup"/, 'College workspace must expose a restore-backup control');
assert.match(app, /function bindCollegeWorkspaceEvents\(\)/, 'College workspace actions must be wired');
assert.match(html, /data-page="Research Projects"/, 'student research workspace must be reachable');
assert.match(html, /data-page="College Workspace"/, 'college workspace must be reachable');
const specialistNav = html.slice(html.indexOf('<nav class="nav-scroll"'), html.indexOf('</nav>') + 6);
function assertNavigationTier(page, isPlus) {
  const pageIndex = specialistNav.indexOf('data-page="' + page + '"');
  assert.ok(pageIndex >= 0, 'navigation is missing ' + page);
  const groupStart = specialistNav.lastIndexOf('<div class="nav-group', pageIndex);
  const groupEnd = specialistNav.indexOf('>', groupStart);
  const groupOpening = specialistNav.slice(groupStart, groupEnd + 1);
  assert.equal(groupOpening.includes('advanced-nav-group'), isPlus, page + ' must be in the correct access group');
}
for (const page of ['Ensemble Forecasting','Flood Inundation Mapping','Multi-Hazard Interaction','Environmental Digital Twin','Research Projects','Infrastructure Intelligence','What-If Scenario Lab','Interactive Timeline','Scientific Reports','College Workspace']) {
  assertNavigationTier(page, true);
}
for (const page of ['Thermal Satellite','Weather Station Network','Landslide Susceptibility Screening','Forecast Validation Centre']) {
  assertNavigationTier(page, false);
}
assert.match(html, /STUDENT PLUS · SPATIAL RESEARCH/, 'the spatial Plus group must contain only advanced spatial research');
assert.match(css, /\.student-plan-tools/, 'Student Plan feature cards must have responsive styling');
assert.match(app, /function studentPlanToolsMarkup\(\)/, 'Student Plan must render the advanced tool launcher');
assert.match(app, /STUDENT_PLAN_FEATURE_PAGES/, 'advanced tool routes must be tracked as Student Plan features');
assert.match(app, /const restrictedStudentFeature=!state\.studentPlusAccess&&STUDENT_PLAN_FEATURE_PAGES\.has\(state\.page\)/, 'Student Plus routes must render a locked access screen for free users');
assert.match(app, /function studentPlanFeatureGatePage\(page\)/, 'locked Student Plus routes must explain the plan and access state');
assert.match(app, /official warning links and phone notifications/, 'essential public safety information must stay in the Free tier');
assert.match(app, /Basic Data Laboratory:/, 'basic data exploration must remain in the Free tier');
assert.match(app, /Ensemble Forecasting/, 'Student Plus must retain specialist multi-model forecasting');
assert.match(app, /Global Intelligence and the interactive 3D Earth globe/, 'Free tier must advertise the new global explorer');
assert.match(app, /async function fetchWaterloggingOsmContext\(/, 'the 360 scene must retrieve nearby mapped road and building geometry');
assert.match(app, /function setWaterloggingMapView\(viewName\)/, 'the area explorer must switch between map and native local 360° photos');
assert.match(app, /function updateWaterloggingNative360Depth\(/, 'rainfall calculations must update the native scene depth badge');
assert.match(app, /data-waterlogging-region="tn"/, 'area explorer must provide a Tamil Nadu map preset');
assert.match(app, /data-waterlogging-region="india"/, 'area explorer must provide an India map preset');
assert.match(css, /\.waterlogging-native360-stage/, 'the native 360 rendering surface must be styled');
const studentToolsStart = app.indexOf('function studentPlanToolsMarkup()');
const studentToolsEnd = app.indexOf('function researchProjectsPage()', studentToolsStart);
const studentTools = app.slice(studentToolsStart, studentToolsEnd);
assert.equal((studentTools.match(/\{title:/g) || []).length, 7, 'Student Plan must expose all seven moved tools');
for (const title of ['Multi-Hazard Analysis','Forecast Validation','Infrastructure','Digital Twin','What-If Scenarios','Interactive Timeline','Scientific Reports']) {
  assert.ok(studentTools.includes("title:'" + title + "'"), 'Student Plan launcher is missing ' + title);
}

assert.match(app, /saved only in this browser on this device/, 'student workspace must disclose local-only storage');
assert.match(app, /not yet a live multi-user portal or shared cloud workspace/, 'college prototype must disclose that it is not cloud collaboration');
assert.match(app, /function refreshWorkspacePreviewEntitlement\(\)/, 'workspace access must be checked with Supabase before rendering');
assert.match(app, /state\.supabase\.rpc\('has_forecastra_owner_preview'\)/, 'owner preview must still use the server-side allowlist check');
assert.match(app, /state\.supabase\.rpc\('has_forecastra_student_plus_access'\)/, 'Student Plus access must use the server-side entitlement check');
assert.match(app, /auth\.signInWithOAuth/, 'owner preview must support Google sign-in');
assert.match(app, /provider:'google'/, 'owner preview sign-in must use Google');
assert.match(app, /if\(!state\.studentPlusAccess\)return workspaceAccessGatePage\('student'\)/, 'student workspace must be gated without owner preview entitlement');
assert.match(app, /if\(!state\.studentPlusAccess\)return workspaceAccessGatePage\('college'\)/, 'college workspace must be gated without owner preview entitlement');
assert.match(app, /ownerPreviewStatusPanel\(\)/, 'Plans page must show current owner-preview status');
assert.doesNotMatch(app, /muhamadroshan07@gmail\.com/i, 'the approved email must not be hard-coded into the public app bundle');
assert.match(ownerPreviewMigration, /alter table app_private\.forecastra_workspace_preview_allowlist enable row level security/i, 'owner allowlist must have row-level security');
assert.match(ownerPreviewMigration, /security invoker/i, 'owner entitlement function must run with caller permissions');
assert.match(ownerPreviewMigration, /grant execute on function public\.has_forecastra_owner_preview\(\) to authenticated/i, 'only authenticated users may call the entitlement RPC');
assert.match(ownerPreviewMigration, /revoke all on table app_private\.forecastra_workspace_preview_allowlist from public, anon, authenticated/i, 'public and anonymous roles must not read the owner allowlist');
assert.doesNotMatch(ownerPreviewMigration, /muhamadroshan07@gmail\.com/i, 'the owner email must not be committed in the public migration');

const multihazard = read('supabase/functions/forecastra-multihazard/index.ts');
const warnings = read('supabase/functions/forecastra-india-warnings/index.ts');
const climateIngest = read('supabase/functions/forecastra-open-climate-ingest/index.ts');
const intelligenceHub = read('supabase/functions/forecastra-intelligence-hub/index.ts');

assert.ok(multihazard.includes('Promise.all(tasks.map'), 'multi-hazard providers must run concurrently');
assert.ok(multihazard.includes('AbortSignal.timeout(8_000)'), 'multi-hazard upstream requests need bounded timeouts');
assert.ok(multihazard.includes('cachedSourceRecords'), 'failed hazard feeds must be able to use labelled database snapshots');
assert.ok(warnings.includes('cacheReused'), 'SACHET warm-cache use must remain visible in provenance');
assert.ok(warnings.includes('runPool(nodes, 10'), 'SACHET detail retrieval must use bounded concurrency');
assert.ok(climateIngest.includes('AbortSignal.timeout(timeoutMs)'), 'climate imports must support source-specific deadlines');
assert.ok(climateIngest.includes('"application/json",\n    12_000,'), 'OISST metadata fetch must fail fast');
assert.ok(app.includes('restoreWeatherCache'), 'the Overview must restore a recent cached forecast');
assert.ok(app.includes('weatherCacheUsed'), 'cached forecast state must be visibly labelled');
assert.ok(app.includes('overviewElevationValue'), 'elevation must update separately from forecast rendering');
assert.ok(intelligenceHub.includes('dataQuality'), 'hub status must include data-quality context');
assert.ok(intelligenceHub.includes('has_forecastra_student_plus_access'), 'protected intelligence endpoints must enforce Student Plus server-side');
assert.ok(intelligenceHub.includes('floodGeocodedEventRows'), 'hub must expose flood geolocation coverage');
assert.ok(intelligenceHub.includes('rowsWithQualityReviewFlags'), 'hub must expose river review-flag count');
assert.ok(intelligenceHub.includes('verifiedActiveOfficialAlertRows'), 'hub must expose verified active CAP alert count');
assert.ok(app.includes('dataQuality: data.dataQuality'), 'Research AI must receive live data quality metadata');
assert.ok(app.includes('LIVE DATA QUALITY &amp; FRESHNESS'), 'scientific reports must show live dataset freshness');


const quickDepth = getResponseDepthPolicy('concise', 'Explain current rainfall.');
const standardDepth = getResponseDepthPolicy('standard', 'Explain current rainfall.');
const deepDepth = getResponseDepthPolicy('deep', 'Explain current rainfall.');
assert.match(quickDepth.responseDepthGuidance, /QUICK ANSWER/, 'Quick mode must select concise answer guidance');
assert.equal(quickDepth.responseTokenBudget, 450, 'Quick mode must use the compact answer token budget');
assert.match(standardDepth.responseDepthGuidance, /STANDARD ANSWER/, 'Standard mode must select standard answer guidance');
assert.equal(standardDepth.responseTokenBudget, 850, 'Standard mode must use the standard answer token budget');
assert.match(deepDepth.responseDepthGuidance, /DEEP ANALYSIS/, 'Deep mode must select the deep-analysis guidance');
assert.equal(deepDepth.responseTokenBudget, 1800, 'Deep mode must receive the larger answer token budget');
assert.equal(selectUsageKeyHash('same-user-id', 'same-account-hash', 'ip-hash-a'), 'same-account-hash', 'a signed-in account must use its account quota key');
assert.equal(selectUsageKeyHash('same-user-id', 'same-account-hash', 'ip-hash-b'), 'same-account-hash', 'a signed-in account must share one quota across different network addresses');
assert.equal(selectUsageKeyHash('', '', 'ip-hash-a'), 'ip-hash-a', 'anonymous daily quotas must use their network hash');
assert.equal(shouldConsumeDailyQuota(true), false, 'the private allowlisted owner must bypass the daily quota charge');
assert.equal(shouldConsumeDailyQuota(false), true, 'non-owner accounts must be charged against the daily quota');
assert.equal(buildOwnerUsage().owner_access, true, 'the owner usage response must be explicitly marked');
assert.equal(buildOwnerUsage().research_ai.unlimited, true, 'the owner response must expose uncapped daily Research AI');
assert.match(ai, /sha256\("forecastra-anonymous-ip:" \+ forwarded\)/, 'anonymous daily usage must not use the caller-rotatable browser token');
assert.doesNotMatch(ai, /safeBrowserToken/, 'the anonymous daily quota must ignore caller-rotatable browser tokens');
assert.match(ai, /selectUsageKeyHash\(verifiedUser\?\.id, accountUsageKeyHash, anonymousUsageKeyHash\)/, 'the verified user identity must actually select the account bucket');
assert.match(ai, /if \(!shouldConsumeDailyQuota\(ownerAccess\)\)/, 'the owner bypass must control the daily quota consumption path');
assert.match(ai, /AbortSignal\.timeout\(4000\)/, 'optional auth lookups must time out and preserve anonymous access');
assert.match(ai, /chargedUsageDate = typeof dailyUsage\.usage_date === "string"/, 'the quota charge must retain the database-selected usage date');
assert.match(ai, /p_usage_date: chargedUsageDate/, 'failed AI calls must refund the date actually charged');
assert.match(quotaRefundMigration, /'usage_date',v_today/, 'the daily consumption RPC must return its authoritative usage date');
assert.match(quotaRefundMigration, /p_usage_date date/, 'the refund RPC must require the original usage date');
assert.match(app, /requestStillCurrent\(\)/, 'late usage responses must be ignored after an auth-session change');
assert.match(app, /setInterval\(refreshDailyUsage,60\*1000\)/, 'daily usage counts must refresh from the server periodically');
assert.match(app, /newerLocalMessages=state\.chat\.slice\(chatLengthAtStart\)/, 'history loading must preserve messages added while it is in flight');
assert.equal((app.match(/responseDepth: 'standard'/g) || []).length, 1, 'response-depth state must be declared only once');
assert.match(app, /responseDepth:\$\('aiResponseDepth'\)\?\.value/, 'the selected answer depth must be sent to the AI endpoint');
assert.match(app, /Owner access active · no daily Research AI or advanced-graph cap\./, 'owner access messaging must describe the daily cap accurately');
assert.match(app, /'விரைவு'/, 'new answer-depth controls must include Tamil translations');
assert.match(app, /'गहन विश्लेषण'/, 'new answer-depth controls must include Hindi translations');
assert.match(app, /has_forecastra_student_plus_access/, 'Student Plus access must be verified by Supabase');

console.log('FORECASTRA integrity checks passed.');
