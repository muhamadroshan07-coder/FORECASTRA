import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../FORECASTRA_GitHub_Pages_Ready/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const html = read('docs/index.html');
const app = read('docs/app.js');
const css = read('docs/styles.css');
const ai = read('supabase/functions/forecastra-ai/index.ts');
const weatherSources = read('supabase/functions/forecastra-weather-sources/index.ts');
const visualCrossing = read('supabase/functions/forecastra-visual-crossing/index.ts');
const readiness = read('DATA_SOURCE_READINESS.md');
const ownerPreviewMigration = read('supabase/migrations/20261210160328_forecastra_workspace_owner_preview_allowlist.sql');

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
assert.match(ai, /Request is too large/, 'public AI endpoint must reject oversized request bodies');
assert.match(weatherSources, /WEATHERAPI_KEY/, 'WeatherAPI cross-check must remain server-side');
assert.match(weatherSources, /OPENWEATHER_API_KEY/, 'OpenWeather cross-check must remain server-side');
assert.match(visualCrossing, /VISUAL_CROSSING_KEY/, 'Visual Crossing API key must remain server-side');
assert.match(readiness, /Flood prediction validation remains NOT EVALUATED/, 'readiness must not imply flood-model validation');
assert.match(css, /body\.simple-navigation \.advanced-nav-group/, 'simple mode must hide specialist navigation groups');
assert.match(html, /data-page="Plans &amp; Access"/, 'the subscription plans page must be reachable from navigation');
assert.match(html, /20261214-india-street-coverage-v5/, 'dashboard must load the latest India/Tamil Nadu KartaView coverage assets');
assert.match(html, /20261214-globe-free-tools-inapp-streetview-v2/, 'dashboard must load the current Google Maps Embed configuration version');
assert.match(app, /function updateWaterloggingStreetView\(\)/, 'area explorer must update the keyless KartaView street imagery viewer');
assert.match(app, /async function loadKartaViewPhotos\(force=false\)/, 'area explorer must load public KartaView street imagery without an embedded Google API key');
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
for (const page of ['Multi-Hazard Interaction','Forecast Validation Centre','Infrastructure Intelligence','Environmental Digital Twin','What-If Scenario Lab','Interactive Timeline','Scientific Reports']) {
  const pageIndex = specialistNav.indexOf('data-page="' + page + '"');
  const plusGroupIndex = specialistNav.lastIndexOf('class="nav-group advanced-nav-group"', pageIndex);
  const publicGroupIndex = specialistNav.lastIndexOf('class="nav-group"', pageIndex);
  assert.ok(pageIndex >= 0 && plusGroupIndex > publicGroupIndex, page + ' must remain inside the collapsed Student Plus navigation');
}
assert.doesNotMatch(html, /SPATIAL RESEARCH/, 'the empty spatial navigation group must be removed');
assert.match(css, /\.student-plan-tools/, 'Student Plan feature cards must have responsive styling');
assert.match(app, /function studentPlanToolsMarkup\(\)/, 'Student Plan must render the advanced tool launcher');
assert.match(app, /STUDENT_PLAN_FEATURE_PAGES/, 'advanced tool routes must be tracked as Student Plan features');
assert.match(app, /const restrictedStudentFeature=!state\.ownerPreviewAccess&&STUDENT_PLAN_FEATURE_PAGES\.has\(state\.page\)/, 'Student Plus routes must render a locked access screen for free users');
assert.match(app, /function studentPlanFeatureGatePage\(page\)/, 'locked Student Plus routes must explain the plan and access state');
assert.match(app, /Official warning links, phone notifications and essential safety information/, 'essential public safety information must stay in the Free tier');
assert.match(app, /Basic Data Laboratory access: local dataset uploads and simple charts/, 'basic data exploration must remain in the Free tier');
assert.match(app, /Ensemble Forecasting/, 'Student Plus must retain specialist multi-model forecasting');
assert.match(app, /Global Intelligence and the interactive 3D Earth globe/, 'Free tier must advertise the new global explorer');
assert.match(app, /async function loadKartaViewPhotos\(force=false\)/, 'keyless KartaView photo search must be available inside the area explorer');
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

console.log('FORECASTRA integrity checks passed.');
