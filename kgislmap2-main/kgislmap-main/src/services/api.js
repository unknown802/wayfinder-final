const BASE_URL = 'http://localhost:5000';


export async function fetchLocations() {
  try {
    const res = await fetch(`${BASE_URL}/locations`);
    if (!res.ok) throw new Error('Failed to fetch locations');
    return await res.json();
  } catch (error) {
    console.error('Error fetching locations:', error);
    return [];
  }
}

// Called when a user opens the app by scanning a QR code
// locationId is extracted from WAYFINDER_LOC_<uuid> in the URL
export async function recordQRScan(locationId) {
  try {
    await fetch(`${BASE_URL}/qr-codes/scan-by-location/${locationId}`, { method: 'POST' });
  } catch (error) {
    // Non-critical — don't break the app if this fails
    console.warn('Could not record QR scan:', error);
  }
}

/**
 * fetchNodeRoute
 * Calls the Node.js A* backend to compute the shortest walking route
 * between two campus locations using the navigation graph.
 *
 * @param {string} sourceName      — Location name (must match `locations` table)
 * @param {string} destinationName — Location name (must match `locations` table)
 * @returns {Promise<Object>}      — Normalised route result
 */
export async function fetchNodeRoute(sourceName, destinationName) {
  const url = `${BASE_URL}/api/navigation/route?source=${encodeURIComponent(sourceName)}&destination=${encodeURIComponent(destinationName)}`;
  const res = await fetch(url);

  const data = await res.json();

  if (!data.success) {
    throw new Error(data.message || 'Route not found');
  }

  // Normalise A* response into the shape the UI already understands:
  //   path_svg  = [[x, y], ...]  (used by InteractiveCampusMap)
  //   total_distance_m  (estimate: 1 SVG px ≈ 0.25 m at this campus scale)
  //   estimated_time_min
  const PX_TO_M = 0.25;
  const WALK_SPEED_M_PER_MIN = 80;
  const distM = Math.round(data.distance * PX_TO_M);
  const timeMin = Math.max(1, Math.round(distM / WALK_SPEED_M_PER_MIN));

  return {
    success: true,
    source: data.source,
    destination: data.destination,
    // Raw A* fields
    distance_px: data.distance,
    nodeCount: data.nodeCount,
    edgeCount: data.edgeCount,
    turnCount: data.turnCount,
    path: data.path,
    // UI-compatible fields
    path_svg: data.path.map(n => [n.x, n.y]),
    path_simplified_svg: data.path.map(n => [n.x, n.y]),
    total_distance_m: distM,
    estimated_time_min: timeMin,
    // Navigation instructions
    instructions: data.instructions || [],
    landmarksUsed: data.landmarksUsed || [],
  };
}
