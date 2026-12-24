/* FORECASTRA local terrain-routing context.
 * Samples Copernicus DEM GLO-90 through the Open-Meteo Elevation API.
 * D8 routing here is a clipped, unconditioned local-grid proxy only.
 * It is not a hydrologically conditioned catchment or street-drain model.
 */
(function attachForecastraTerrainContext(root) {
  'use strict';

  const GRID_SIZE = 17;
  const CELL_SPACING_M = 90;
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const CACHE_PREFIX = 'forecastra-water-terrain-v1:';
  const memoryCache = new Map();

  function finite(value) {
    return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  }

  function createGridPoints(latitude, longitude, gridSize = GRID_SIZE, cellSpacingM = CELL_SPACING_M) {
    const lat = Number(latitude);
    const lon = Number(longitude);
    const size = Number(gridSize);
    const spacing = Number(cellSpacingM);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 ||
        !Number.isFinite(lon) || lon < -180 || lon > 180) {
      throw new RangeError('A valid WGS84 coordinate is required.');
    }
    if (!Number.isInteger(size) || size < 3 || size > 31 || size % 2 === 0 ||
        !Number.isFinite(spacing) || spacing < 30 || spacing > 500) {
      throw new RangeError('Terrain grid settings are outside the supported range.');
    }
    const midpoint = Math.floor(size / 2);
    const metresPerDegreeLongitude = 111320 * Math.max(0.15, Math.abs(Math.cos(lat * Math.PI / 180)));
    const metresPerDegreeLatitude = 111320;
    const points = [];
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        const northingM = (midpoint - row) * spacing;
        const eastingM = (column - midpoint) * spacing;
        points.push({
          row,
          column,
          latitude: lat + northingM / metresPerDegreeLatitude,
          longitude: lon + eastingM / metresPerDegreeLongitude
        });
      }
    }
    return { points, targetIndex: midpoint * size + midpoint, gridSize: size, cellSpacingM: spacing };
  }

  function median(values) {
    const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function analyzeElevationGrid(input = {}) {
    const gridSize = Number(input.gridSize || GRID_SIZE);
    const cellSpacingM = Number(input.cellSpacingM || CELL_SPACING_M);
    const elevations = Array.isArray(input.elevations) ? input.elevations.map(value => finite(value) ? Number(value) : null) : [];
    const expected = gridSize * gridSize;
    if (!Number.isInteger(gridSize) || gridSize < 3 || gridSize > 31 || gridSize % 2 === 0 ||
        !Number.isFinite(cellSpacingM) || cellSpacingM <= 0 || elevations.length !== expected) {
      throw new TypeError('A complete, odd-sized elevation grid is required.');
    }
    const targetIndex = Math.floor(gridSize / 2) * gridSize + Math.floor(gridSize / 2);
    const targetElevationM = elevations[targetIndex];
    const valid = elevations.reduce((count, value) => count + (finite(value) ? 1 : 0), 0);
    if (!finite(targetElevationM) || valid < Math.ceil(expected * 0.8)) {
      throw new Error('Terrain coverage is too incomplete for a local comparison.');
    }

    const directions = [
      [-1, -1, Math.SQRT2], [-1, 0, 1], [-1, 1, Math.SQRT2],
      [0, -1, 1], [0, 1, 1],
      [1, -1, Math.SQRT2], [1, 0, 1], [1, 1, Math.SQRT2]
    ];
    const downstream = new Int32Array(expected);
    downstream.fill(-1);
    const targetNeighbours = [];
    let targetSteepestSlopePercent = null;

    for (let row = 0; row < gridSize; row += 1) {
      for (let column = 0; column < gridSize; column += 1) {
        const index = row * gridSize + column;
        const elevation = elevations[index];
        if (!finite(elevation)) continue;
        let steepestSlope = 0;
        let steepestIndex = -1;
        for (const [rowOffset, columnOffset, distanceFactor] of directions) {
          const nextRow = row + rowOffset;
          const nextColumn = column + columnOffset;
          if (nextRow < 0 || nextRow >= gridSize || nextColumn < 0 || nextColumn >= gridSize) continue;
          const nextIndex = nextRow * gridSize + nextColumn;
          const neighbourElevation = elevations[nextIndex];
          if (!finite(neighbourElevation)) continue;
          const slope = (elevation - neighbourElevation) / (cellSpacingM * distanceFactor);
          if (slope > steepestSlope) {
            steepestSlope = slope;
            steepestIndex = nextIndex;
          }
          if (index === targetIndex) targetNeighbours.push(neighbourElevation);
        }
        downstream[index] = steepestIndex;
      }
    }

    for (const [rowOffset, columnOffset, distanceFactor] of directions) {
      const nextRow = Math.floor(gridSize / 2) + rowOffset;
      const nextColumn = Math.floor(gridSize / 2) + columnOffset;
      if (nextRow < 0 || nextRow >= gridSize || nextColumn < 0 || nextColumn >= gridSize) continue;
      const neighbour = elevations[nextRow * gridSize + nextColumn];
      if (finite(neighbour)) {
        const slope = Math.abs(Number(targetElevationM) - Number(neighbour)) / (cellSpacingM * distanceFactor);
        targetSteepestSlopePercent = Math.max(targetSteepestSlopePercent || 0, slope * 100);
      }
    }

    // Since every routed edge points strictly downhill, descending elevation
    // order provides a topological propagation order without inventing flow
    // across flat cells.
    const accumulation = new Float64Array(expected);
    for (let index = 0; index < expected; index += 1) {
      if (finite(elevations[index])) accumulation[index] = 1;
    }
    const order = Array.from({ length: expected }, (_, index) => index)
      .filter(index => finite(elevations[index]))
      .sort((a, b) => Number(elevations[b]) - Number(elevations[a]));
    for (const index of order) {
      const destination = downstream[index];
      if (destination >= 0) accumulation[destination] += accumulation[index];
    }

    const validElevations = elevations.filter(finite).map(Number);
    const neighbourMedianM = median(targetNeighbours);
    const localFlowAccumulationCells = Math.max(0, accumulation[targetIndex] - 1);
    return {
      model: 'local_d8_dem_routing_proxy',
      source: 'Copernicus DEM 2021 GLO-90 via Open-Meteo Elevation API',
      demResolutionM: 90,
      gridSize,
      cellSpacingM,
      gridWidthM: (gridSize - 1) * cellSpacingM,
      gridHeightM: (gridSize - 1) * cellSpacingM,
      sampledCells: expected,
      validCells: valid,
      validSamplePercent: Math.round(valid / expected * 100),
      targetElevationM: Number(targetElevationM),
      localMinimumElevationM: Math.min(...validElevations),
      localMaximumElevationM: Math.max(...validElevations),
      localReliefM: Math.max(...validElevations) - Math.min(...validElevations),
      neighbourMedianElevationM: neighbourMedianM,
      targetMinusNeighbourMedianM: neighbourMedianM === null ? null : Number(targetElevationM) - neighbourMedianM,
      steepestAdjacentReliefPercent: targetSteepestSlopePercent,
      localFlowAccumulationCells,
      localFlowAccumulationAreaKm2: localFlowAccumulationCells * cellSpacingM * cellSpacingM / 1000000,
      interpretation: 'Terrain-only D8 routing proxy inside this sampled window; not a hydrologically conditioned catchment. It is clipped at the grid edge, does not fill depressions, and does not include channels, culverts, drains, buildings or field checks.',
      notSuitableFor: ['street-level water depth', 'a complete upstream catchment boundary', 'drain capacity', 'flood probability', 'road-safety decisions']
    };
  }

  async function fetchElevationChunk(points) {
    const params = new URLSearchParams({
      latitude: points.map(point => point.latitude.toFixed(6)).join(','),
      longitude: points.map(point => point.longitude.toFixed(6)).join(',')
    });
    const options = {};
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      options.signal = AbortSignal.timeout(25000);
    }
    const response = await fetch('https://api.open-meteo.com/v1/elevation?' + params.toString(), options);
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.error || !Array.isArray(payload?.elevation) || payload.elevation.length !== points.length) {
      throw new Error(payload?.reason || 'The 90 m terrain elevation service returned incomplete data.');
    }
    return payload.elevation;
  }

  async function getLocalTerrainContext(latitude, longitude, options = {}) {
    const points = createGridPoints(latitude, longitude);
    const cacheKey = CACHE_PREFIX + Number(latitude).toFixed(4) + ',' + Number(longitude).toFixed(4);
    const now = Date.now();
    if (options.force !== true) {
      const inMemory = memoryCache.get(cacheKey);
      if (inMemory && now - inMemory.savedAt < CACHE_TTL_MS) return { ...inMemory.data, cached: true };
      try {
        const stored = JSON.parse(root.localStorage?.getItem(cacheKey) || 'null');
        if (stored?.data && finite(stored.savedAt) && now - Number(stored.savedAt) < CACHE_TTL_MS) {
          memoryCache.set(cacheKey, stored);
          return { ...stored.data, cached: true };
        }
      } catch (_) {}
    }

    const chunks = [];
    for (let index = 0; index < points.points.length; index += 100) {
      chunks.push(points.points.slice(index, index + 100));
    }
    const elevationsByChunk = await Promise.all(chunks.map(fetchElevationChunk));
    const elevations = elevationsByChunk.flat();
    const data = analyzeElevationGrid({
      elevations,
      gridSize: points.gridSize,
      cellSpacingM: points.cellSpacingM
    });
    const record = { savedAt: now, data };
    memoryCache.set(cacheKey, record);
    try { root.localStorage?.setItem(cacheKey, JSON.stringify(record)); } catch (_) {}
    return { ...data, cached: false };
  }

  root.FORECASTRA_TERRAIN_CONTEXT = Object.freeze({
    createGridPoints,
    analyzeElevationGrid,
    getLocalTerrainContext
  });
})(typeof window !== 'undefined' ? window : globalThis);
