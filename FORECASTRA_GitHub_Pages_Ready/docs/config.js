/* FORECASTRA public browser configuration.
 * This file is committed to GitHub Pages and is visible to everyone.
 * Only use browser-safe values here: Supabase publishable/anon key and a Cesium token
 * restricted to the published site domain. Never put Groq, Visual Crossing, or service-role secrets here.
 */
window.FORECASTRA_CONFIG = {
  // Set this to your separately hosted backend origin, e.g. https://your-api.example.com
  apiBaseUrl: '',
  // Safe only when Supabase Row Level Security is correctly enabled on every exposed table.
  supabaseUrl: 'https://jmwvpdpefpwybmgrywnt.supabase.co',
  supabaseAnonKey: 'sb_publishable_k3mVA3lVU_vyFjKQjOmQqQ_3faHzlot',
  // Use a Cesium ion token restricted to your GitHub Pages domain and read-only permissions.
  cesiumToken: '',
  // Mapillary READ client access token. MapillaryJS uses this in the browser; it is visible to site visitors.
  mapillaryAccessToken: 'MLY|40763222886658963|4cbd49680369d01e6d40f41a588f7777',
  // Optional Maps JavaScript API key for the in-app Google Street View option.
  // Leave blank to hide the Street View option. This browser-visible key MUST be restricted
  // in Google Cloud to Maps JavaScript API and these HTTP referrers:
  // https://forecastra.pages.dev/* and https://ux-redesign.forecastra.pages.dev/*
  // Add any final custom production domain there as well. Never commit an unrestricted key.
  // Do not reuse the Map Tiles API key below unless it has its own separate, verified restrictions.
  GOOGLE_MAPS_KEY: '',
  // Optional Google Maps Platform Map Tiles API key. This is visible in the browser:
  // restrict it to the FORECASTRA GitHub Pages referrer and the Map Tiles API only.
  // Photorealistic 3D Tiles requires Google billing and may incur usage charges.
  googlePhotorealistic3DTilesKey: '',
  groqModel: 'openai/gpt-oss-120b'
};
