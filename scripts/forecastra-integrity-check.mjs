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

assert.match(html, /id="simpleNavigationToggle"/, 'navigation must expose a simple/advanced mode toggle');
assert.equal((html.match(/advanced-nav-group/g) || []).length, 4, 'four specialist navigation groups should be collapsible');
assert.match(app, /overview-research-ai-card/, 'overview must surface Research AI');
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

const multihazard = read('supabase/functions/forecastra-multihazard/index.ts');
const warnings = read('supabase/functions/forecastra-india-warnings/index.ts');
const climateIngest = read('supabase/functions/forecastra-open-climate-ingest/index.ts');
const intelligenceHub = read('supabase/functions/forecastra-intelligence-hub/index.ts');

assert.match(multihazard, /Promise\\.all\\(tasks\\.map/, 'multi-hazard providers must run concurrently');
assert.match(multihazard, /AbortSignal\\.timeout\\(8_000\\)/, 'multi-hazard upstream requests need bounded timeouts');
assert.match(multihazard, /cachedSourceRecords/, 'failed hazard feeds must be able to use labelled database snapshots');
assert.match(warnings, /cacheReused/, 'SACHET warm-cache use must remain visible in provenance');
assert.match(warnings, /runPool\\(nodes, 10/, 'SACHET detail retrieval must use bounded concurrency');
assert.match(climateIngest, /AbortSignal\\.timeout\\(timeoutMs\\)/, 'climate imports must support source-specific deadlines');
assert.match(climateIngest, /application\\/json',[\\s\\S]{0,100}12_000/, 'OISST metadata fetch must fail fast');
assert.match(app, /restoreWeatherCache/, 'the Overview must restore a recent cached forecast');
assert.match(app, /weatherCacheUsed/, 'cached forecast state must be visibly labelled');
assert.match(app, /overviewElevationValue/, 'elevation must update separately from forecast rendering');
assert.match(intelligenceHub, /dataQuality/, 'hub status must include data-quality context');
assert.match(intelligenceHub, /floodGeocodedEventRows/, 'hub must expose flood geolocation coverage');

console.log('FORECASTRA integrity checks passed.');
