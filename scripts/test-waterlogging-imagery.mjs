import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const sandbox = { window: {} };
runInNewContext(
  readFileSync('FORECASTRA_GitHub_Pages_Ready/docs/config.js', 'utf8'),
  sandbox,
  { timeout: 1000 }
);
const config = sandbox.window.FORECASTRA_CONFIG || {};
const mapillaryToken = String(config.mapillaryAccessToken || '');
const radiusMeters = 5000;
const locations = [
  { name: 'Central Chennai', lat: 13.0827, lon: 80.2707 },
  { name: 'Porur', lat: 13.0350, lon: 80.1560 },
  { name: 'Poonamallee', lat: 13.0480, lon: 80.0950 },
  { name: 'Anna Nagar', lat: 13.0850, lon: 80.2100 },
  { name: 'Ambattur', lat: 13.1143, lon: 80.1548 },
  { name: 'Avadi', lat: 13.1067, lon: 80.0970 },
  { name: 'Madhavaram', lat: 13.1485, lon: 80.2314 },
  { name: 'Thiruvottiyur', lat: 13.1594, lon: 80.3000 },
  { name: 'Guindy', lat: 13.0067, lon: 80.2206 },
  { name: 'Adyar', lat: 13.0067, lon: 80.2570 },
  { name: 'Velachery', lat: 12.9750, lon: 80.2200 },
  { name: 'Perungudi', lat: 12.9600, lon: 80.2400 },
  { name: 'Sholinganallur', lat: 12.9010, lon: 80.2279 },
  { name: 'Tambaram', lat: 12.9249, lon: 80.1000 }
];
const rad = value => value * Math.PI / 180;
function distanceMeters(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const q = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(Math.max(0, 1 - q)));
}
function kartaRows(payload) {
  const candidates = [payload?.result?.data, payload?.result?.photos, payload?.data, payload?.photos];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && Array.isArray(candidate.data)) return candidate.data;
    if (candidate && Array.isArray(candidate.photos)) return candidate.photos;
  }
  return [];
}
async function inspectLocation(location) {
  const cosLat = Math.max(.2, Math.cos(rad(location.lat)));
  const dLat = radiusMeters / 111320, dLon = radiusMeters / (111320 * cosLat);
  const [mapillary, kartaview, panoramax] = await Promise.allSettled([
    (async () => {
      if (!mapillaryToken.startsWith('MLY|')) return { count: 0, note: 'token not configured' };
      const bbox = [location.lon-dLon, location.lat-dLat, location.lon+dLon, location.lat+dLat].join(',');
      const params = new URLSearchParams({
        fields: 'id,is_pano,computed_geometry',
        bbox, is_pano: 'true', limit: '2000'
      });
      const response = await fetch('https://graph.mapillary.com/images?' + params, {
        headers: { Authorization: 'OAuth ' + mapillaryToken, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      const images = Array.isArray(payload?.data) ? payload.data : [];
      return { count: images.filter(image => {
        if (!(image.is_pano === true || image.is_pano === 'true' || image.is_pano === 1)) return false;
        const coordinates = image.computed_geometry?.coordinates || image.geometry?.coordinates;
        return Array.isArray(coordinates) && coordinates.length >= 2 &&
          distanceMeters(location,{lat:Number(coordinates[1]),lon:Number(coordinates[0])}) <= radiusMeters;
      }).length };
    })(),
    (async () => {
      const params = new URLSearchParams({
        lat: location.lat.toFixed(6), lng: location.lon.toFixed(6), zoomLevel: '18',
        nwLat: (location.lat+dLat).toFixed(6), nwLng: (location.lon-dLon).toFixed(6),
        seLat: (location.lat-dLat).toFixed(6), seLng: (location.lon+dLon).toFixed(6),
        itemsPerPage: '150', searchFieldOfView: '360', fieldOfView: '360',
        projection: 'SPHERE', join: 'sequence'
      });
      const response = await fetch('https://api.kartaview.org/2.0/photo/?' + params, {
        headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      return { count: kartaRows(payload).filter(record => {
        const photo = record?.data && typeof record.data === 'object' ? record.data : record;
        const fov = Number(photo?.fieldOfView);
        const projection = String(photo?.projection || '').toUpperCase();
        const photoLat = Number(photo?.lat ?? photo?.matchLat), photoLon = Number(photo?.lng ?? photo?.matchLng);
        return Number.isFinite(fov) && fov >= 359.5 &&
          ['SPHERE','SPHERICAL','EQUIRECTANGULAR'].includes(projection) &&
          Number.isFinite(photoLat) && Number.isFinite(photoLon) &&
          distanceMeters(location,{lat:photoLat,lon:photoLon}) <= radiusMeters;
      }).length };
    })(),
    (async () => {
      const params = new URLSearchParams({
        place_position: location.lon.toFixed(6)+','+location.lat.toFixed(6),
        place_distance: '0-'+radiusMeters, filter: 'field_of_view = 360',
        sortby: '-ts', limit: '100'
      });
      const response = await fetch('https://api.panoramax.xyz/api/search?' + params, {
        headers: { Accept: 'application/geo+json, application/json' },
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      const features = Array.isArray(payload?.features) ? payload.features : [];
      return { count: features.filter(feature => {
        const properties=feature?.properties||{}, orientation=properties['pers:interior_orientation']||{};
        const fov=Number(properties.field_of_view??properties['field_of_view']??
          properties['geovisio:field_of_view']??orientation.field_of_view??
          properties['pers:interior_orientation.field_of_view']);
        const coordinates=feature?.geometry?.coordinates;
        return Number.isFinite(fov)&&fov>=359.5&&Array.isArray(coordinates)&&coordinates.length>=2&&
          distanceMeters(location,{lat:Number(coordinates[1]),lon:Number(coordinates[0])})<=radiusMeters;
      }).length };
    })()
  ]);
  const summary = result => result.status==='rejected'
    ? 'unavailable ('+(result.reason?.message||'request failed')+')'
    : String(result.value.count)+(result.value.note?' ('+result.value.note+')':'');
  console.log('[360 coverage · 5 km] '+location.name+
    ' | Mapillary: '+summary(mapillary)+
    ' | KartaView: '+summary(kartaview)+
    ' | Panoramax: '+summary(panoramax));
}
for (const location of locations) await inspectLocation(location);
console.log('Diagnostic only: zero means no matching public contributor panorama was returned for that sample area.');
