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
  // Optional Google Maps Platform Map Tiles API key. This is visible in the browser:
  // restrict it to the FORECASTRA GitHub Pages referrer and the Map Tiles API only.
  // Photorealistic 3D Tiles requires Google billing and may incur usage charges.
  googlePhotorealistic3DTilesKey: '',
  // Optional Maps Embed API key, restricted to this site and Maps Embed API.
  googleMapsEmbedApiKey: '',
  groqModel: 'openai/gpt-oss-120b'
};
