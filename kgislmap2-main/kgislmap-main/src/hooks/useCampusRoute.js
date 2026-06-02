/**
 * useCampusRoute.js
 * ─────────────────
 * React hook that fetches a walking route from the Node.js A* backend.
 * Returns { routeData, isLoading, error }.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchNodeRoute } from '../services/api';

// ── Legacy stubs (kept for import compatibility) ─────────────────────────────
export function getNearestNode() { return null; }
export function findShortestPath() { return []; }
export function buildStepInstructions() { return []; }

// ── Main hook ────────────────────────────────────────────────────────────────
/**
 * useCampusRoute
 *
 * @param {Object|null} source      — { id, name, … }
 * @param {Object|null} destination — { id, name, … }
 * @returns {{ routeData: Object|null, isLoading: boolean, error: string|null, refetch: Function }}
 *
 * routeData shape (normalised from A* backend):
 *   success              boolean
 *   total_distance_m     number   (SVG px × 0.25)
 *   estimated_time_min   number
 *   path_svg             Array<[svgX, svgY]>
 *   path                 Array<{ id, name, x, y }>  (raw nodes)
 *   nodeCount            number
 *   edgeCount            number
 *   turnCount            number
 */
export function useCampusRoute(source, destination) {
  const [routeData, setRouteData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState(null);

  const fetchIdRef = useRef(0);

  const fetchRoute = useCallback(async () => {
    if (!source || !destination) return;
    if (!source.name || !destination.name) return;

    const id = ++fetchIdRef.current;
    setIsLoading(true);
    setError(null);
    setRouteData(null);

    try {
      const data = await fetchNodeRoute(source.name, destination.name);

      if (id === fetchIdRef.current) {
        setRouteData(data);
      }
    } catch (err) {
      if (id === fetchIdRef.current) {
        console.error('[useCampusRoute] A* backend error:', err);
        setError(err.message || 'Failed to compute route');
        setRouteData(null);
      }
    } finally {
      if (id === fetchIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [source?.name, destination?.name]);

  useEffect(() => {
    fetchRoute();
  }, [fetchRoute]);

  return { routeData, isLoading, error, refetch: fetchRoute };
}

export default useCampusRoute;
