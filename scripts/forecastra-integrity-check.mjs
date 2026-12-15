import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const config = read('docs/config.js');
const ai = read('supabase/functions/forecastra-ai/index.ts');
const weatherSources = read('supabase/functions/forecastra-weather-sources/index.ts');
const visualCrossing = read('supabase/functions/forecastra-visual-crossing/index.ts');
const readiness = read('DATA_SOURCE_READINESS.md');
const ownerPreviewMigration = read('supabase/migrations/20261210160328_forecastra_workspace_owner_preview_allowlist.sql');
const quotaRefundMigration = read('supabase/migrations/20261215062300_forecastra_daily_quota_refund_uses_charge_date.sql');

assert.match(html, /id="simpleNavigationToggle"/, 'navigation must expose a simple/advanced mode toggle');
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
assert.match(html, /20261215-google-streetview-plus-access-v2/, 'dashboard must load the Google Street View and updated access assets');
assert.match(html, /20261214-globe-free-tools-inapp-streetview-v2/, 'dashboard must load the current Google Maps Embed configuration version');
assert.match(app, /data-waterlogging-provider="google"/, 'area explorer must expose Google Street View as an in-app provider');
assert.match(app, /id="waterloggingGoogleStreetMap"/, 'Google Street View provider must include a real map mount element');
assert.match(app, /id="waterloggingGoogleStreetStatus"/, 'Google Street View provider must include a visible status message');
assert.match(app, /googleMaps\.importLibrary\('streetView'\)/, 'Google Street View must load its dedicated JavaScript library');
assert.match(app, /new maps\.Map\(node/, 'Google Maps must be mounted in the FORECASTRA page');
assert.match(app, /new maps\.StreetViewPanorama\(panoramaNode/, 'Street View must render into its own 360-degree pane');
assert.match(app, /map\.setStreetView\(panorama\)/, 'Pegman and map clicks must control the same dedicated panorama');
assert.match(app, /id="waterloggingGoogleStreetPanorama"/, 'the dedicated panorama mount must exist');
assert.match(app, /streetViewControl:true/, 'Google map must expose its built-in Pegman control');
assert.match(app, /function updateWaterloggingStreetView\(\)/, 'area explorer must update the KartaView street imagery viewer');
assert.match(app, /async function loadKartaViewPhotos\(force=false\)/, 'area explorer must load public KartaView street imagery without an embedded Google API key');
assert.match(app, /WATERLOGGING_CYCLONE_EVENTS/, 'area explorer must include source-backed historical cyclone map profiles');
assert.match(app, /dateFrom/, 'historical KartaView searches must request the selected event date window');
assert.match(app, /function updateWaterloggingFloodSimulation\(\)/, '360-degree viewer must provide the adjustable reconstructed flood-water layer');
assert.match(app, /SIMULATED FLOOD SCENE/, 'the reconstructed water layer must be labelled as simulated');
assert.match(css, /\.waterlogging-flood-refraction/, 'the 360-degree flood-water overlay must be styled');
assert.match(css, /\.waterlogging-google-street-map/, 'the Google Street View map must have a visible container');
assert.match(css, /\.waterlogging-street-provider-tabs/, 'street imagery provider buttons must be styled');
assert.match(html, /accountAccessButton/, 'the top bar must expose Google sign in and sign out');
assert.match(html, /LIMITED ACCESS/, 'the top banner must show Limited Access for Free users');
assert.match(html, /Student Plus · 5 advanced modules/, 'the top banner must show the five Plus modules');
assert.ok(config.includes('googleMapsJavaScriptApiKey'), 'browser config must expose the optional Google Maps JavaScript API key slot');
assert.ok(app.includes('function loadGoogleMapsJavaScriptAPI()'), 'the app must load Google Maps JavaScript API on demand');
assert.ok(app.includes('new maps.StreetViewService()'), 'the app must query Google Street View panorama coverage');
assert.ok(app.includes('streetViewControl:true'), 'the Google map must include the native Pegman control');
assert.ok(app.includes('FREE_DAILY_LIMITS'), 'Free fair-use daily limits must be defined');
assert.ok(app.includes("consumeFreeDailyLimit('locationSearches'"), 'location searches must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('historicalQueries'"), 'historical archive queries must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('datasetUploads'"), 'dataset/report uploads must be daily limited');
assert.ok(app.includes("consumeFreeDailyLimit('reportExports'"), 'report exports must be daily limited');
assert.ok(app.includes('data-waterlogging-provider="google"'), 'the Street View panel must expose the Google provider');
assert.ok(app.includes("new Set(['Ensemble Forecasting','Flood Inundation Mapping','Multi-Hazard Interaction','Environmental Digital Twin','Research Projects'])"), 'exactly five advanced modules must be Plus gated');
assert.match(app, /responseDepth/, 'Research AI must expose selectable response depth');
assert.match(app, /function compactAIContextValue\(/, 'Research AI must compact loaded environmental context before transport');
assert.match(app, /function compactAIContextForRequest\(/, 'Research AI must fit environmental context within a UTF-8 byte budget');
assert.match(app, /function prepareAIRequestBody\(/, 'all Research AI callers must receive a bounded request body');
assert.match(app, /slice\(-4\)[\s\S]*?aiUtf8Trim\(message\.content,450\)/, 'the browser must send only four compact history messages, matching the backend limit');
assert.match(app, /AI_REQUEST_MAX_BYTES = 40_000/, 'the browser must stay safely below the 48 KB edge-function limit');
assert.match(app, /waterloggingAIDepthAssessment/, 'the flood viewer must provide an AI evidence-first depth assessment action');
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
for (const page of ['Ensemble Forecasting','Flood Inundation Mapping','Multi-Hazard Interaction','Environmental Digital Twin','Research Projects']) {
  assertNavigationTier(page, true);
}
for (const page of ['Thermal Satellite','Weather Station Network','Landslide Susceptibility Screening','Forecast Validation Centre','Infrastructure Intelligence','What-If Scenario Lab','Interactive Timeline','Scientific Reports']) {
  assertNavigationTier(page, false);
}
assert.match(html, /STUDENT PLUS · SPATIAL RESEARCH/, 'the spatial Plus group must contain only advanced spatial research');
assert.match(css, /\.student-plan-tools/, 'Student Plan feature cards must have responsive styling');
assert.match(app, /function studentPlanToolsMarkup\(\)/, 'Student Plan must render the advanced tool launcher');
assert.match(app, /STUDENT_PLAN_FEATURE_PAGES/, 'advanced tool routes must be tracked as Student Plan features');
assert.match(app, /const restrictedStudentFeature=!state\.ownerPreviewAccess&&STUDENT_PLAN_FEATURE_PAGES\.has\(state\.page\)/, 'Student Plus routes must render a locked access screen for free users');
assert.match(app, /function studentPlanFeatureGatePage\(page\)/, 'locked Student Plus routes must explain the plan and access state');
assert.match(app, /official warning links and phone notifications/, 'essential public safety information must stay in the Free tier');
assert.match(app, /Basic Data Laboratory:/, 'basic data exploration must remain in the Free tier');
assert.match(app, /Ensemble Forecasting/, 'Student Plus must retain specialist multi-model forecasting');
assert.match(app, /Global Intelligence and the interactive 3D Earth globe/, 'Free tier must advertise the new global explorer');
assert.match(app, /async function loadKartaViewPhotos\(force=false\)/, 'keyless KartaView photo search must be available inside the area explorer');
assert.ok(app.includes('api.kartaview.org/1.0/list/nearby-photos/'), 'street imagery must use the anonymous nearby-photo endpoint');
assert.ok(app.includes("method:'POST',mode:'cors',credentials:'omit'"), 'anonymous nearby-photo searches must use a public form POST');
assert.ok(app.includes('apiCode!==600'), 'KartaView HTTP 200 responses must be checked for API success status');
assert.ok(app.includes('function isKartaView360(photo)'), 'only KartaView SPHERE projections may be labelled as true 360 panoramas');
assert.ok(app.includes('projectionYaw'), '360 panorama orientation must use projection yaw metadata');
assert.ok(app.includes('function waterloggingKartaRadiusMeters()'), 'the area explorer must allow an adjustable street imagery search radius');
assert.ok(app.includes('function kartaStoragePath'), 'storage-relative imagery paths must be resolved through the current KartaView host');
assert.match(app, /api\.kartaview\.org\/2\.0\/photo\//, 'area explorer must use the public KartaView photo catalogue');
assert.ok(app.includes('api.kartaview.org/2.0/sequence/tiles/{x}/{y}/{z}.png'), 'area explorer must display keyless KartaView imagery coverage tiles');
assert.ok(app.includes('function setWaterloggingMapRegion(region)'), 'area explorer must provide India and Tamil Nadu map presets');
assert.ok(app.includes('function setWaterloggingCoverageEnabled(enabled)'), 'area explorer must allow coverage overlay to be toggled');
assert.ok(app.includes('waterloggingKartaViewRequestToken'), 'new street clicks must supersede stale nearby-photo requests');
assert.ok(app.includes('selectGlobeLocation(selectedLat,selectedLon).then'), 'clicking a map location must open nearby street imagery');
assert.ok(app.includes('KartaView contributors · CC BY-SA 4.0'), 'street imagery must show contributor attribution and its licence');
assert.ok(app.includes('data-waterlogging-region="tn"'), 'area explorer must provide a Tamil Nadu view preset');
assert.ok(app.includes('data-waterlogging-region="india"'), 'area explorer must provide an India view preset');
assert.ok(app.includes('id="toggleKartaViewCoverage"'), 'area explorer must expose a KartaView coverage toggle');
assert.doesNotMatch(app, /waterloggingGoogleStreetViewFallbackLink|waterloggingGoogleStreetViewLink/, 'Street View must not redirect out of FORECASTRA');
assert.match(css, /\.karta-view-stage/, 'the KartaView panorama and photo stage must be styled');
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
assert.match(app, /state\.supabase\.rpc\('has_forecastra_owner_preview'\)/, 'workspace access must use the server-side preview allowlist check');
assert.match(app, /auth\.signInWithOAuth/, 'owner preview must support Google sign-in');
assert.match(app, /provider:'google'/, 'owner preview sign-in must use Google');
assert.match(app, /if\(!state\.ownerPreviewAccess\)return workspaceAccessGatePage\('student'\)/, 'student workspace must be gated without owner preview entitlement');
assert.match(app, /if\(!state\.ownerPreviewAccess\)return workspaceAccessGatePage\('college'\)/, 'college workspace must be gated without owner preview entitlement');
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
assert.match(html, /Student Plus · 5 advanced modules/, 'the five Plus modules must be visible in the top access banner');

console.log('FORECASTRA integrity checks passed.');
