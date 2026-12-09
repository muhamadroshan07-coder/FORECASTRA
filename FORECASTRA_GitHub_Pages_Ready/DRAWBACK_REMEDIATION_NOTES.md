# FORECASTRA — Drawback Remediation Notes

Review date: 9 December 2026  
Repository: `muhamadroshan07-coder/FORECASTRA`

This note distinguishes code that already exists from limitations that remain. A source file or configured endpoint is not proof of a successful live request, complete data coverage or scientific validation.

## 1. Research AI discoverability and cross-module reasoning

**Correction:** Research AI already has a dedicated workspace, chat history, prompt examples and a server-side Groq → OpenRouter routing path. The former description that the assistant was simply "not prominent" was incomplete.

**Changes in this commit:** The Overview now has a prominent Research AI entry point. The first-run sidebar defaults to essential pages, while specialist research pages remain available through a toggle. Research AI now requests relevant flood-inventory, river, infrastructure, cyclone, multi-hazard, ocean/tsunami, air-quality, traffic, historical-weather and source-registry evidence when the question calls for it. Results are cached briefly and labelled by retrieval state.

**Remaining limitation:** The assistant only receives values returned by successful source requests or modules already loaded in the session. It must report a module as unavailable or not loaded rather than inventing data.

## 2. Weather-provider redundancy

**Correction:** WeatherAPI and OpenWeather cross-check functions already exist. They provide optional current-condition comparisons; they are not automatic forecast failover providers. Open-Meteo remains the primary forecast source.

**Remaining limitation:** Different providers may use different observation, interpolation and model methods. A current-condition cross-check cannot replace an hourly/daily forecast or prove forecast accuracy. Provider credentials and successful responses must be checked at runtime.

## 3. Historical weather analytics

**Correction:** The Visual Crossing Edge Function and browser integration already exist. The integration requires the server-side `VISUAL_CROSSING_KEY` secret and supports recent daily history requests.

**Changes in this commit:** Research AI can request a recent Visual Crossing history series when a question explicitly asks for historical weather or the past 30 days.

**Remaining limitation:** Recent daily history is not a long-term climate normal, a homogeneous station record or a forecast-verification dataset. The app must show unavailable when the secret/provider is not configured or the call fails.

## 4. Public AI security and abuse resistance

**Correction:** Public no-login access already has server-side provider keys, origin checks, request-size limits and a durable per-network rate limit. The public publishable key is not user authentication, and browser Origin checks do not stop non-browser clients from making requests.

**Remaining limitation:** No-login public access cannot guarantee protection against distributed abuse or all cost spikes. Keep the durable quota, monitor usage, and configure provider-side spending limits and alerts. Never move provider credentials into browser files.

## 5. User experience complexity

**Changes in this commit:** First-time visitors see the essential navigation groups. Specialist Intelligence Lab, Hazard Research, Spatial Research and Mobility & Response groups can be revealed without deleting or disabling those workspaces. Research AI is also reachable directly from the Overview.

**Remaining limitation:** The specialist screens still contain technical terms. Each should continue to add plain-language explanations, units, provenance and clear "not available" states.

## 6. Reliability and scientific verification

**Correction:** A live endpoint, a stored row count or a successful deployment is not a scientific accuracy result.

The latest readiness snapshot in the repository (8 December 2026) reports:
- Weather verification is a pilot: 24 Chennai Airport forecast-vintage comparisons but only 3 distinct METAR observation times. This is not broad India-wide forecast validation.
- Flood prediction validation remains **NOT EVALUATED**: 6,876 historical flood inventory rows, zero verified event-coordinate pairs, and zero Model A/Model B comparison runs or event-level score rows.
- River-level records contain quality-review flags and do not provide discharge values.
- Mapped drainage features do not establish hydraulic capacity, condition or blockage.

**Changes in this commit:** A GitHub Actions integrity workflow checks browser JavaScript syntax and verifies that the main integration/security/scientific guardrails remain present.

**Remaining limitation:** Static integrity tests do not replace live API smoke tests, independent station matching, event geolocation, held-out evaluation, calibration or field validation. Do not claim a validated flood probability until the required event-level experiment exists.

## Recommended order of further scientific work

1. Build a source-audited, independently geolocated flood-event evaluation set. Keep location, event date, observation source and uncertainty traceable.
2. Run pre-registered Model A / Model B comparisons on held-out events, then report precision, recall, false-alarm rate, lead time and calibration only when supported.
3. Expand weather verification across stations, variables, lead times and seasons. Keep forecast vintages separate from observations.
4. Continue improving module-specific plain-language explanations and provider health reporting.
