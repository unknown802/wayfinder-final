// ── Central API configuration for Admin Panel ──────────────
const BASE_URL = 'http://localhost:5000';

// Generic fetch helper with error handling
async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `API error ${res.status}`);
  return data;
}

// ── Dashboard ────────────────────────────────────────────────
export const getDashboardStats = () => apiFetch('/dashboard/stats');

// ── Buildings ────────────────────────────────────────────────
export const getBuildingStats  = ()        => apiFetch('/buildings/stats');
export const getBuildings      = ()        => apiFetch('/buildings');
export const getBuildingById   = (id)      => apiFetch(`/buildings/${id}`);
export const createBuilding    = (data)    => apiFetch('/buildings', { method: 'POST', body: JSON.stringify(data) });
export const updateBuilding    = (id,data) => apiFetch(`/buildings/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteBuilding    = (id)      => apiFetch(`/buildings/${id}`, { method: 'DELETE' });

// ── Locations ────────────────────────────────────────────────
export const getLocationStats  = ()            => apiFetch('/locations/stats');
export const getAdminLocations = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return apiFetch(`/locations/admin${qs ? '?' + qs : ''}`);
};
export const getLocationById   = (id)          => apiFetch(`/locations/${id}`);
export const createLocation    = (data)        => apiFetch('/locations', { method: 'POST', body: JSON.stringify(data) });
export const updateLocation    = (id, data)    => apiFetch(`/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const toggleVisibility  = (id, visible) => apiFetch(`/locations/${id}/visibility`, { method: 'PATCH', body: JSON.stringify({ is_visible: visible }) });
export const deleteLocation    = (id)          => apiFetch(`/locations/${id}`, { method: 'DELETE' });

// ── Categories ───────────────────────────────────────────────
export const getCategories = () => apiFetch('/categories');
export const createCategory    = (data)    => apiFetch('/categories', { method: 'POST', body: JSON.stringify(data) });
export const updateCategory    = (id,data) => apiFetch(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteCategory    = (id)      => apiFetch(`/categories/${id}`, { method: 'DELETE' });

// ── Landmarks ────────────────────────────────────────────────
export const getLandmarkStats  = ()        => apiFetch('/landmarks/stats');
export const getLandmarks      = ()        => apiFetch('/landmarks');
export const getLandmarkById   = (id)      => apiFetch(`/landmarks/${id}`);
export const createLandmark    = (data)    => apiFetch('/landmarks', { method: 'POST', body: JSON.stringify(data) });
export const updateLandmark    = (id,data) => apiFetch(`/landmarks/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteLandmark    = (id)      => apiFetch(`/landmarks/${id}`, { method: 'DELETE' });

// ── Navigation Routes ────────────────────────────────────────
export const getRouteStats       = ()        => apiFetch('/navigation-routes/stats');
export const getNavigationRoutes = ()        => apiFetch('/navigation-routes');
export const getRouteById        = (id)      => apiFetch(`/navigation-routes/${id}`);
export const createRoute         = (data)    => apiFetch('/navigation-routes', { method: 'POST', body: JSON.stringify(data) });
export const updateRoute         = (id,data) => apiFetch(`/navigation-routes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteRoute         = (id)      => apiFetch(`/navigation-routes/${id}`, { method: 'DELETE' });

// ── QR Codes ─────────────────────────────────────────────────
export const getQRCodeStats  = ()        => apiFetch('/qr-codes/stats');
export const getQRCodes      = ()        => apiFetch('/qr-codes');
export const getQRCodeById   = (id)      => apiFetch(`/qr-codes/${id}`);
export const createQRCode    = (data)    => apiFetch('/qr-codes', { method: 'POST', body: JSON.stringify(data) });
export const updateQRCode    = (id,data) => apiFetch(`/qr-codes/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteQRCode    = (id)      => apiFetch(`/qr-codes/${id}`, { method: 'DELETE' });
