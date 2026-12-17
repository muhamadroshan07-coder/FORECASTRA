# FORECASTRA — Environmental Intelligence

**An educational environmental-intelligence platform built by Quantum Minds.**

FORECASTRA brings weather, rainfall, climate context, geospatial views and hazard-research tools into one interactive dashboard. It is designed to help students and curious users explore environmental information, understand relationships between datasets, and ask better research questions.

## Explore FORECASTRA

- **Live demonstration:** https://forecastra.pages.dev/
- **Source code:** https://github.com/muhamadroshan07-coder/FORECASTRA

## What you can explore

- **Weather and rainfall:** Explore forecast conditions and rainfall information.
- **Interactive Earth:** View environmental information through map-based and 3D geographic experiences.
- **Hazard research:** Explore flood-related context, cyclone tracking, ocean information and disaster-monitoring views.
- **Climate analytics:** Examine environmental patterns and historical context.
- **Research AI:** Ask questions about weather, climate and natural hazards.
- **Data Laboratory:** Explore data and research-oriented tools in one workspace.

The dashboard includes areas such as Overview, Global Intelligence, 3D Earth, Forecast, Rainfall, Flood Intelligence, Ocean & Tsunami, Thermal Satellite, Cyclone Tracking, Climate Analytics, Historical Explorer, Research AI and Data Laboratory. The availability and completeness of individual data layers can vary.

## Why we built it

Environmental information is often spread across different websites and datasets. FORECASTRA is a student-built effort to bring useful environmental context together and make it easier to explore how weather, rainfall, geography and hazards may be related.

The project was developed by **Team Quantum Minds** for learning, research exploration and innovation.

## Technology

- **Frontend and hosting:** HTML, CSS, JavaScript and Cloudflare Pages.
- **Backend services:** Supabase Edge Functions.
- **Research AI:** Groq, called through a server-side function.
- **Weather and environmental data:** Open-Meteo forecast, geocoding, elevation and historical archive services.
- **Visualisation:** Interactive charts, maps and 3D Earth components.

The production frontend is hosted at https://forecastra.pages.dev/. The `ux-redesign` branch preview is https://ux-redesign.forecastra.pages.dev/. Supabase Edge Functions remain separately deployed; the previous Render origin is retained temporarily for compatibility.

## Scientific scope and responsible use

FORECASTRA is an evolving educational and research prototype. A screening indicator or visualisation should not be interpreted as a scientifically validated flood probability, street-level inundation forecast or official disaster warning unless its page explicitly documents validation evidence.

Do not use FORECASTRA as an emergency-response authority. For real-world safety decisions, check the latest alerts and instructions from the relevant official agencies, including IMD, NDMA and local authorities.

Data coverage, update frequency and provider availability can vary by location and module. Always check the source labels and timestamps shown in the dashboard.

## Hosting and backend notes

- Cloudflare Pages publishes the static website from `FORECASTRA_GitHub_Pages_Ready/docs/` (production: `https://forecastra.pages.dev/`; `ux-redesign` branch preview: `https://ux-redesign.forecastra.pages.dev/`).
- The Research AI function is named `forecastra-ai` and is deployed to the connected Supabase project.
- The browser uses the Supabase project URL and publishable key from `FORECASTRA_GitHub_Pages_Ready/docs/config.js`.
- The Groq API key must remain server-side as a Supabase Edge Function secret named `GROQ_API_KEY`.

Never commit Groq keys, Supabase secret keys, service-role keys, passwords or `.env` files to GitHub. Never put private provider credentials in `docs/config.js` or browser JavaScript. If a key is exposed, revoke it and generate a replacement.

## Feedback and contributions

Questions, constructive feedback and suggestions are welcome through the repository's GitHub Issues.

**Made by Quantum Minds.**
