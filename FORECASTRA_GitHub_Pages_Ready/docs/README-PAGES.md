# FORECASTRA Cloudflare Pages frontend

This directory contains the public static frontend published by Cloudflare Pages. Production: https://forecastra.pages.dev/

## Important
Cloudflare Pages serves the static frontend; it does not execute the Node.js `server.js` backend. Open-Meteo and RainViewer browser-side features can work directly, but Groq AI and Visual Crossing require a separately hosted backend.

Before enabling a backend, edit `config.js` and set `apiBaseUrl` to the backend origin. The backend must allow CORS from `https://forecastra.pages.dev` and the branch preview `https://ux-redesign.forecastra.pages.dev` and must keep private secrets in its own environment variables.

Only use a Supabase publishable/anon key with Row Level Security correctly configured. Use a read-only Cesium token restricted to this site domain. Never add Groq, Visual Crossing, Supabase service-role, or other private secrets here.
