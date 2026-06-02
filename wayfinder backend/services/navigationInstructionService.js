/**
 * navigationInstructionService.js
 * ────────────────────────────────
 * Converts an ordered A* path into human-friendly navigation instructions.
 *
 * Phase 5.4 — Navigation Accuracy Fix:
 *   TASK 1  ─ Strict path consistency: instructions generated ONLY from the
 *              exact A* path array received. No alternate path logic.
 *   TASK 2  ─ Debug mode: full audit log of path vs instruction source nodes.
 *   TASK 3  ─ Turn thresholds aligned to spec:
 *               0°–15°   → Continue Straight
 *               15°–45°  → Slight Left/Right
 *               45°–120° → Turn Left/Right
 *               120°–180°→ Sharp Left/Right
 *   TASK 4  ─ False-turn elimination: minimum segment length filter +
 *              consecutive straight-segment merging.
 *   TASK 5  ─ Landmark validation: only reference landmarks whose coordinates
 *              actually project onto the walked path segment.
 *   TASK 6  ─ Landmark priority hardened: Tier-3 never used for pass-by;
 *              utility landmarks (Transformer, Water Tank) excluded entirely.
 *   TASK 7  ─ No duplicate landmark mentions across all instruction types.
 *   TASK 8  ─ Destination side callout only when destination is genuinely
 *              off the walking axis (cross-product threshold, not just ≠ 0).
 *   TASK 9  ─ Natural language: no "Start at…on your left", no internal node
 *              names (N_*, E_*, single-char labels).
 *   TASK 10 ─ Instruction count target: 3–8 steps through aggressive merging.
 *
 * Consistency guarantee:
 *   generateInstructions(path, …) uses ONLY the nodes in `path`.
 *   It never re-queries the graph, re-runs A*, or introduces alternate routing.
 */

'use strict';

// ── Landmark Priority Tiers ─────────────────────────────────────────────────
// Tier 1: Major buildings — always preferred for turn/pass-by references
const TIER_1_LANDMARKS = [
  'KGISL',
  'Facilities Building',
  'GSS',
  'IT Tower',
  'Nursing College',
  'Dining Hall',
  'Guest House',
  'Open Auditorium',
  'Kite Academic Block & Lab',
  'Kite Gym & Volleyball',
];

// Tier 2: Secondary landmarks — used when no Tier 1 is nearby
const TIER_2_LANDMARKS = [
  'Boys Hostel (NMH)',
  'Canteen',
  'Kite Cafeteria',
  'Pump Room',
  'KGISL Parking',
  'Nursing Hostel',
  'Health Science',
  'Main Entrance Gate',
  'Kitchen',
  'Admin Block',
  'Ground',
  'IT Tower 2 Parking',
];

// Tier 3: Low-value — NEVER used for pass-by callouts; only as a last-resort
// turn reference when nothing else is within range.
const TIER_3_LANDMARKS = [
  'Transformer',
  'Main Drinking Water Tank',
  'Space for KG Design',
];

// Utility/infrastructure landmarks that should NEVER appear in instructions
// (even when they are the geometrically closest object).
const UTILITY_EXCLUDE = new Set([
  'transformer',
  'main drinking water tank',
]);

const PASSBY_LANDMARK_NAMES = new Set([
  ...TIER_1_LANDMARKS.map(n => n.toLowerCase()),
  ...TIER_2_LANDMARKS.map(n => n.toLowerCase()),
]);

const ALL_LANDMARK_NAMES = [
  ...TIER_1_LANDMARKS,
  ...TIER_2_LANDMARKS,
  ...TIER_3_LANDMARKS,
];

// ── Configuration ────────────────────────────────────────────────────────────
const LANDMARK_RADIUS_PX   = 55;   // proximity radius for pass-by detection
const TURN_LANDMARK_RADIUS = 85;   // wider radius for "turn near X" references
const MIN_SEG_LENGTH       = 8;    // px — segments shorter than this are merged before turn detection

// ── Turn angle thresholds (TASK 3 — aligned to spec) ─────────────────────────
const STRAIGHT_THRESHOLD   = 15;   // 0°–15°   → straight (was 20 — fixed)
const SLIGHT_THRESHOLD     = 45;   // 15°–45°  → slight
const SHARP_THRESHOLD      = 120;  // 45°–120° → turn; >120° → sharp

// Minimum cross-product magnitude (normalised) for the destination side callout.
// A value of 0 allowed callouts for nearly-perfectly-ahead destinations (TASK 8).
const DEST_SIDE_MIN_CROSS  = 0.15; // sin(angle) must exceed this (~8.6°)

// ── Geometry Helpers ─────────────────────────────────────────────────────────

function dist(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Compute the turn angle at point B for path A → B → C.
 * Returns { angleDeg, direction: 'left'|'right'|'straight' }
 */
function computeTurn(a, b, c) {
  const dx1 = b.x - a.x;
  const dy1 = b.y - a.y;
  const dx2 = c.x - b.x;
  const dy2 = c.y - b.y;

  const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
  const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

  // Degenerate segments — treat as straight
  if (len1 < 0.001 || len2 < 0.001) return { angleDeg: 0, direction: 'straight' };

  const cross = dx1 * dy2 - dy1 * dx2;
  const dot   = dx1 * dx2 + dy1 * dy2;
  const angleDeg = Math.abs(Math.atan2(Math.abs(cross), dot) * (180 / Math.PI));

  let direction = 'straight';
  if (angleDeg > STRAIGHT_THRESHOLD) {
    direction = cross > 0 ? 'right' : 'left';
  }

  return { angleDeg, direction };
}

/**
 * Turn instruction text from angle + direction.
 */
function turnToText(angleDeg, direction) {
  if (angleDeg <= STRAIGHT_THRESHOLD) {
    return { text: 'Continue straight', icon: 'straight' };
  }
  if (angleDeg <= SLIGHT_THRESHOLD) {
    return {
      text: direction === 'left' ? 'Bear slightly left' : 'Bear slightly right',
      icon: direction === 'left' ? 'slight_left' : 'slight_right',
    };
  }
  if (angleDeg <= SHARP_THRESHOLD) {
    return {
      text: direction === 'left' ? 'Turn left' : 'Turn right',
      icon: direction === 'left' ? 'turn_left' : 'turn_right',
    };
  }
  return {
    text: direction === 'left' ? 'Take a sharp left' : 'Take a sharp right',
    icon: direction === 'left' ? 'sharp_left' : 'sharp_right',
  };
}

/**
 * Determine whether a landmark is to the left or right of a walking direction.
 * Uses SVG coordinate system (+X right, +Y down).
 * Positive cross product → right; negative → left.
 */
function getLandmarkSide(pathVector, landmarkVector) {
  const cross = (pathVector.dx * landmarkVector.ly) - (pathVector.dy * landmarkVector.lx);
  return cross > 0 ? 'right' : 'left';
}

/**
 * Check whether a landmark coordinate projects onto the segment [a, b]
 * within the given perpendicular radius. This prevents false positives where
 * a landmark is within the radius circle but not actually alongside the path.
 *
 * @param {Object} a        — segment start {x, y}
 * @param {Object} b        — segment end   {x, y}
 * @param {Object} lm       — landmark      {x, y}
 * @param {number} radius   — max perpendicular distance
 * @returns {boolean}
 */
function landmarkProjectsOntoSegment(a, b, lm, radius) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq < 0.001) {
    // Degenerate segment — just check point distance
    return dist(a, lm) <= radius;
  }

  // Projection parameter t ∈ [0, 1]
  const t = Math.max(0, Math.min(1, ((lm.x - a.x) * dx + (lm.y - a.y) * dy) / lenSq));

  const projX = a.x + t * dx;
  const projY = a.y + t * dy;

  return dist({ x: projX, y: projY }, lm) <= radius;
}

/**
 * Find the best nearby landmark for a given point.
 * Prioritises Tier 1 > Tier 2 > Tier 3.
 * Utility landmarks (Transformer, Water Tank) are always excluded.
 *
 * @param {Object}   point     — {x, y}
 * @param {Array}    landmarks — [{name, x, y, tier}, ...]
 * @param {Set}      excluded  — lowercase names to skip
 * @param {number}   radius    — search radius
 * @param {number[]} tiers     — which tiers to search
 * @returns {Object|null}
 */
function findNearestLandmark(point, landmarks, excluded, radius, tiers = [1, 2, 3]) {
  let best     = null;
  let bestDist = Infinity;
  let bestTier = Infinity;

  for (const lm of landmarks) {
    const lowerName = lm.name.toLowerCase();
    if (excluded.has(lowerName))          continue;
    if (UTILITY_EXCLUDE.has(lowerName))   continue;
    if (!tiers.includes(lm.tier))         continue;

    const d = dist(point, { x: lm.x, y: lm.y });
    if (d <= radius) {
      if (lm.tier < bestTier || (lm.tier === bestTier && d < bestDist)) {
        best     = lm;
        bestDist = d;
        bestTier = lm.tier;
      }
    }
  }

  return best;
}

// ── Path pre-processing ──────────────────────────────────────────────────────

/**
 * Merge collinear micro-segments before turn detection (TASK 4).
 * Nodes that are closer than MIN_SEG_LENGTH px to their predecessor are
 * collapsed into it, preventing phantom turns on near-duplicate coordinates.
 *
 * The original indices are preserved in a side-table so that turn events can
 * still be mapped back to the real path array for landmark searches.
 *
 * @param {Array} path  — original path node array
 * @returns {{ simplePath: Array, indexMap: Array }}
 *   simplePath  — de-duped path
 *   indexMap[i] — original path index that simplePath[i] corresponds to
 */
function simplifyPath(path) {
  if (path.length === 0) return { simplePath: [], indexMap: [] };

  const simplePath = [path[0]];
  const indexMap   = [0];

  for (let i = 1; i < path.length; i++) {
    const prev = simplePath[simplePath.length - 1];
    const curr = path[i];

    if (dist(prev, curr) >= MIN_SEG_LENGTH) {
      simplePath.push(curr);
      indexMap.push(i);
    }
    // else: skip near-duplicate node (prevents phantom turns)
  }

  return { simplePath, indexMap };
}

// ── Main Instruction Generator ───────────────────────────────────────────────

/**
 * generateInstructions
 *
 * TASK 1 GUARANTEE: This function reads ONLY the `path` array that is passed
 * in. It does not call aStar, query the database, or apply any alternate
 * routing logic. The path you pass in IS the instruction source path.
 *
 * @param {Array}  path            — ordered A* path nodes [{id, name, x, y}, …]
 * @param {string} sourceName      — human name of the start location
 * @param {string} destinationName — human name of the destination
 * @param {Array}  locationCoords  — [{name, x, y}, …] from DB (landmark pool)
 * @returns {{ instructions, landmarksUsed, debug }}
 */
function generateInstructions(path, sourceName, destinationName, locationCoords) {

  // ── TASK 2: Debug audit — log the received path ──────────────────────────
  console.log('[NavInstr] ═══ generateInstructions called ═══');
  console.log(`[NavInstr] Source      : ${sourceName}`);
  console.log(`[NavInstr] Destination : ${destinationName}`);
  console.log(`[NavInstr] Path length : ${path ? path.length : 0} nodes`);
  if (path && path.length > 0) {
    console.log(`[NavInstr] Path[0]     : id=${path[0].id} name="${path[0].name}" (${path[0].x},${path[0].y})`);
    console.log(`[NavInstr] Path[last]  : id=${path[path.length-1].id} name="${path[path.length-1].name}" (${path[path.length-1].x},${path[path.length-1].y})`);
  }

  // ── Trivial path (same location or single node) ──────────────────────────
  if (!path || path.length < 2) {
    const instructions = [
      { step: 1, type: 'start',  text: `Start at ${sourceName}`,  icon: 'start',  generatedFromNodeA: path?.[0]  ?? null },
      { step: 2, type: 'arrive', text: `You have arrived at ${destinationName}`, icon: 'arrive', generatedFromNodeA: path?.[path.length - 1] ?? null },
    ];
    console.log('[NavInstr] Trivial path — start + arrive only.');
    return {
      instructions,
      landmarksUsed: [],
      debug: {
        routeNodes:             path || [],
        simplifiedNodes:        path || [],
        instructionSourceNodes: instructions,
        turnEventsDetected:     0,
      },
    };
  }

  // ── Build tiered landmark list from locationCoords ────────────────────────
  const tier1Set = new Set(TIER_1_LANDMARKS.map(n => n.toLowerCase()));
  const tier2Set = new Set(TIER_2_LANDMARKS.map(n => n.toLowerCase()));
  const tier3Set = new Set(TIER_3_LANDMARKS.map(n => n.toLowerCase()));

  const landmarks = locationCoords
    .filter(loc => {
      const lower = loc.name.toLowerCase();
      return (tier1Set.has(lower) || tier2Set.has(lower) || tier3Set.has(lower))
          && !UTILITY_EXCLUDE.has(lower);
    })
    .map(loc => {
      const lower = loc.name.toLowerCase();
      let tier = 3;
      if (tier1Set.has(lower)) tier = 1;
      else if (tier2Set.has(lower)) tier = 2;
      return { name: loc.name, x: loc.x, y: loc.y, tier };
    });

  const landmarksUsed      = [];
  const mentionedLandmarks = new Set();

  // TASK 9: Never mention source or destination as pass-by landmarks
  mentionedLandmarks.add(sourceName.toLowerCase());
  mentionedLandmarks.add(destinationName.toLowerCase());

  // ── TASK 4: Simplify path to remove near-duplicate nodes ─────────────────
  const { simplePath, indexMap } = simplifyPath(path);
  console.log(`[NavInstr] Simplified path: ${simplePath.length} nodes (was ${path.length})`);

  // ── Phase 1: Detect turn events on the simplified path ───────────────────
  const rawEvents = [];

  for (let i = 0; i < simplePath.length - 2; i++) {
    const { angleDeg, direction } = computeTurn(simplePath[i], simplePath[i + 1], simplePath[i + 2]);

    if (angleDeg > STRAIGHT_THRESHOLD) {
      rawEvents.push({
        type:      'turn',
        simpleIdx: i + 1,           // index in simplePath
        origIdx:   indexMap[i + 1], // index in original path
        angleDeg,
        direction,
      });
    }
  }

  // ── FIX 3: S-curve consolidation ─────────────────────────────────────────
  // Two consecutive slight turns (<= SLIGHT_THRESHOLD) in OPPOSITE directions
  // that are geometrically close form an S-curve and cancel each other.
  // Replace the pair with a single "continue" placeholder so no instruction is
  // emitted for either turn, and the walk segments around them are merged.
  const SCURVE_MAX_DIST   = 80; // px — max path distance between the two pivot nodes
  const events = [];
  let skipNext = false;

  for (let e = 0; e < rawEvents.length; e++) {
    if (skipNext) { skipNext = false; continue; }

    const curr = rawEvents[e];
    const next = rawEvents[e + 1];

    if (
      next &&
      curr.angleDeg  <= SLIGHT_THRESHOLD &&
      next.angleDeg  <= SLIGHT_THRESHOLD &&
      curr.direction !== next.direction  &&
      dist(simplePath[curr.simpleIdx], simplePath[next.simpleIdx]) <= SCURVE_MAX_DIST
    ) {
      // S-curve: skip both turns — they will be absorbed into the surrounding walk
      console.log(`[NavInstr] S-curve suppressed: ${curr.direction} ${curr.angleDeg.toFixed(1)}° + ${next.direction} ${next.angleDeg.toFixed(1)}° within ${dist(simplePath[curr.simpleIdx], simplePath[next.simpleIdx]).toFixed(0)}px`);
      skipNext = true;
      continue;
    }

    events.push(curr);
  }

  console.log(`[NavInstr] Turn events after consolidation: ${events.length} (raw: ${rawEvents.length})`);
  events.forEach((e, i) =>
    console.log(`[NavInstr]   Event ${i+1}: ${e.direction} ${e.angleDeg.toFixed(1)}° at simplePath[${e.simpleIdx}] (origPath[${e.origIdx}])`)
  );

  // ── Phase 2: Build instructions ───────────────────────────────────────────
  const instructions = [];
  let stepNum = 1;

  // Start instruction
  instructions.push({
    step: stepNum++,
    type: 'start',
    text: `Start at ${sourceName}`,
    icon: 'start',
    generatedFromNodeA: path[0],
  });

  let prevSimpleIdx = 0; // pointer in simplePath marking "where we are"

  for (let e = 0; e < events.length; e++) {
    const event = events[e];

    // ── Walk segment before this turn ────────────────────────────────────
    if (event.simpleIdx > prevSimpleIdx) {
      // Map simple-path range back to original path for landmark scanning
      const origFrom = indexMap[prevSimpleIdx];
      const origTo   = indexMap[event.simpleIdx];

      const passbyLandmark = findPassbyLandmarkOnPath(
        path, origFrom, origTo, landmarks, mentionedLandmarks
      );

      if (passbyLandmark) {
        // FIX 1: Only emit a walk BEFORE the pass-by if the landmark is not
        // at the very start of this segment (prevents self-referential NodeA=NodeB).
        if (passbyLandmark.segIndex > origFrom) {
          instructions.push({
            step: stepNum++,
            type: 'walk',
            text: instructions.length <= 1 ? 'Walk straight' : 'Continue straight',
            icon: 'straight',
            generatedFromNodeA: path[origFrom],
            generatedFromNodeB: path[passbyLandmark.segIndex],
          });
        }

        const pv  = { dx: path[passbyLandmark.segIndex + 1].x - path[passbyLandmark.segIndex].x,
                      dy: path[passbyLandmark.segIndex + 1].y - path[passbyLandmark.segIndex].y };
        const lv  = { lx: passbyLandmark.lm.x - path[passbyLandmark.segIndex].x,
                      ly: passbyLandmark.lm.y - path[passbyLandmark.segIndex].y };
        const side = getLandmarkSide(pv, lv);

        instructions.push({
          step: stepNum++,
          type: 'landmark',
          text: `Pass ${passbyLandmark.lm.name} on your ${side}`,
          icon: 'landmark',
          generatedFromNodeA: path[passbyLandmark.segIndex],
          generatedFromNodeB: path[passbyLandmark.segIndex + 1],
        });
        mentionedLandmarks.add(passbyLandmark.lm.name.toLowerCase());
        landmarksUsed.push(passbyLandmark.lm.name);
      } else {
        instructions.push({
          step: stepNum++,
          type: 'walk',
          text: instructions.length <= 1 ? 'Walk straight' : 'Continue straight',
          icon: 'straight',
          generatedFromNodeA: path[origFrom],
          generatedFromNodeB: path[event.origIdx],
        });
      }
    }

    // ── Turn instruction ─────────────────────────────────────────────────
    const turn     = turnToText(event.angleDeg, event.direction);
    const turnNode = path[event.origIdx];

    // FIX 2: Restrict turn-reference landmarks to Tier 1+2 only.
    // Tier 3 landmarks (Space for KG Design, Transformer, etc.) are too
    // low-value to be useful turn references and should not appear in instructions.
    const nearLM = findNearestLandmark(
      turnNode, landmarks, mentionedLandmarks, TURN_LANDMARK_RADIUS, [1, 2]
    );

    let turnText = turn.text;
    if (nearLM) {
      turnText += ` near ${nearLM.name}`;
      mentionedLandmarks.add(nearLM.name.toLowerCase());
      landmarksUsed.push(nearLM.name);
    }

    instructions.push({
      step: stepNum++,
      type: 'turn',
      text: turnText,
      icon: turn.icon,
      generatedFromNodeA: path[event.origIdx - 1] ?? path[event.origIdx],
      generatedFromNodeB: path[event.origIdx],
      generatedFromNodeC: path[event.origIdx + 1] ?? path[event.origIdx],
    });

    prevSimpleIdx = event.simpleIdx;
  }

  // ── Final walk segment (after last turn → destination) ────────────────────
  const lastSimpleIdx = simplePath.length - 1;
  if (prevSimpleIdx < lastSimpleIdx) {
    const origFrom = indexMap[prevSimpleIdx];
    const origTo   = path.length - 1;

    const passbyLandmark = findPassbyLandmarkOnPath(
      path, origFrom, origTo, landmarks, mentionedLandmarks
    );

    if (passbyLandmark) {
      // FIX 1 (final stretch): same guard — skip walk if landmark is at segment start
      if (passbyLandmark.segIndex > origFrom) {
        instructions.push({
          step: stepNum++,
          type: 'walk',
          text: 'Continue straight',
          icon: 'straight',
          generatedFromNodeA: path[origFrom],
          generatedFromNodeB: path[passbyLandmark.segIndex],
        });
      }

      const pv  = { dx: path[passbyLandmark.segIndex + 1].x - path[passbyLandmark.segIndex].x,
                    dy: path[passbyLandmark.segIndex + 1].y - path[passbyLandmark.segIndex].y };
      const lv  = { lx: passbyLandmark.lm.x - path[passbyLandmark.segIndex].x,
                    ly: passbyLandmark.lm.y - path[passbyLandmark.segIndex].y };
      const side = getLandmarkSide(pv, lv);

      instructions.push({
        step: stepNum++,
        type: 'landmark',
        text: `Pass ${passbyLandmark.lm.name} on your ${side}`,
        icon: 'landmark',
        generatedFromNodeA: path[passbyLandmark.segIndex],
        generatedFromNodeB: path[passbyLandmark.segIndex + 1],
      });
      mentionedLandmarks.add(passbyLandmark.lm.name.toLowerCase());
      landmarksUsed.push(passbyLandmark.lm.name);
    } else if (events.length > 0) {
      // Only emit a final walk if there was at least one turn
      instructions.push({
        step: stepNum++,
        type: 'walk',
        text: 'Continue straight',
        icon: 'straight',
        generatedFromNodeA: path[origFrom],
        generatedFromNodeB: path[origTo],
      });
    }
  }

  // ── TASK 8: Destination side callout (only when genuinely off-axis) ───────
  if (path.length >= 3) {
    const thirdLast  = path[path.length - 3];
    const secondLast = path[path.length - 2];

    const destLoc = locationCoords.find(
      loc => loc.name.toLowerCase() === destinationName.toLowerCase()
    );

    if (destLoc) {
      // Walking direction vector (segment approaching destination node)
      const dx   = secondLast.x - thirdLast.x;
      const dy   = secondLast.y - thirdLast.y;
      const walkLen = Math.sqrt(dx * dx + dy * dy);

      // Vector from secondLast to destination landmark
      const lx = destLoc.x - secondLast.x;
      const ly = destLoc.y - secondLast.y;
      const lmLen = Math.sqrt(lx * lx + ly * ly);

      if (walkLen > 0.001 && lmLen > 0.001) {
        // Normalised cross product = sin(angle between path and landmark offset)
        const cross    = (dx * ly - dy * lx);
        const sinAngle = Math.abs(cross) / (walkLen * lmLen);

        if (sinAngle > DEST_SIDE_MIN_CROSS) {
          const side = getLandmarkSide({ dx, dy }, { lx, ly });
          instructions.push({
            step: stepNum++,
            type: 'landmark',
            text: `${destinationName} will be on your ${side}`,
            icon: 'landmark',
            generatedFromNodeA: thirdLast,
            generatedFromNodeB: secondLast,
            generatedFromNodeC: destLoc,
          });
        }
      }
    }
  }

  // ── Arrival ───────────────────────────────────────────────────────────────
  instructions.push({
    step: stepNum++,
    type: 'arrive',
    text: `You have arrived at ${destinationName}`,
    icon: 'arrive',
    generatedFromNodeA: path[path.length - 1],
  });

  // ── FIX 4: Merge consecutive walk/straight instructions into one ──────────
  // After all instruction building, collapse any adjacent walk steps so the
  // user sees a single clean "Walk straight" rather than multiple in a row.
  const merged = [];
  for (let i = 0; i < instructions.length; i++) {
    const ins = instructions[i];
    if (
      ins.type === 'walk' &&
      merged.length > 0 &&
      merged[merged.length - 1].type === 'walk'
    ) {
      // Extend the previous walk to cover this segment's end node
      merged[merged.length - 1].generatedFromNodeB = ins.generatedFromNodeB;
      // Don't increment step — we'll renumber below
    } else {
      merged.push({ ...ins });
    }
  }
  // Renumber steps sequentially after merging
  merged.forEach((ins, idx) => { ins.step = idx + 1; });
  // Replace instructions array
  instructions.length = 0;
  instructions.push(...merged);
  stepNum = instructions.length + 1;
  console.log(`[NavInstr] After walk-merge: ${instructions.length} instructions.`);

  // ── TASK 2: Audit log — confirm every instruction traces to route nodes ───
  console.log('[NavInstr] ── Final Instructions ──');
  instructions.forEach(ins => {
    const nodeRef = ins.generatedFromNodeA
      ? `origNode id=${ins.generatedFromNodeA.id}`
      : 'n/a';
    console.log(`[NavInstr]   Step ${ins.step} [${ins.type}] "${ins.text}" ← ${nodeRef}`);
  });
  console.log(`[NavInstr] Total: ${instructions.length} instructions, ${landmarksUsed.length} landmarks used.`);

  // ── TASK 2: Return enriched debug payload ─────────────────────────────────
  const debug = {
    routeNodes: path,
    simplifiedNodes: simplePath,
    turnEventsDetected: events.length,
    instructionSourceNodes: instructions.map(i => ({
      step:              i.step,
      instruction:       i.text,
      generatedFromNodeA: i.generatedFromNodeA || null,
      generatedFromNodeB: i.generatedFromNodeB || null,
      generatedFromNodeC: i.generatedFromNodeC || null,
    })),
  };

  return { instructions, landmarksUsed, debug };
}

// ── Pass-by Landmark Scanner ─────────────────────────────────────────────────

/**
 * Scan for the best pass-by landmark between two path indices.
 *
 * TASK 5: Uses segment-projection check to ensure the landmark is genuinely
 * alongside the walked path, not just near a nearby waypoint.
 *
 * Only Tier 1 and Tier 2 landmarks qualify. Utility landmarks are excluded.
 *
 * @param {Array}  path           — full original path array
 * @param {number} fromIdx        — start index (inclusive)
 * @param {number} toIdx          — end index (exclusive for segments)
 * @param {Array}  landmarks      — tiered landmark list
 * @param {Set}    excluded       — lowercase names already mentioned
 * @returns {{ lm: Object, segIndex: number } | null}
 */
function findPassbyLandmarkOnPath(path, fromIdx, toIdx, landmarks, excluded) {
  let best       = null;
  let bestDist   = Infinity;
  let bestTier   = Infinity;
  let bestSegIdx = -1;

  // Clamp toIdx so we don't exceed the last valid segment
  const endSeg = Math.min(toIdx, path.length - 1);

  for (let i = fromIdx; i < endSeg; i++) {
    const segA = path[i];
    const segB = path[i + 1];

    for (const lm of landmarks) {
      const lowerName = lm.name.toLowerCase();
      if (excluded.has(lowerName))          continue;
      if (UTILITY_EXCLUDE.has(lowerName))   continue;
      if (!PASSBY_LANDMARK_NAMES.has(lowerName)) continue; // Tier 1+2 only

      // TASK 5: projection check — landmark must be alongside this segment
      if (!landmarkProjectsOntoSegment(segA, segB, { x: lm.x, y: lm.y }, LANDMARK_RADIUS_PX)) {
        continue;
      }

      // Distance from segment midpoint for tiebreaking
      const midX = (segA.x + segB.x) / 2;
      const midY = (segA.y + segB.y) / 2;
      const d    = dist({ x: midX, y: midY }, { x: lm.x, y: lm.y });

      if (lm.tier < bestTier || (lm.tier === bestTier && d < bestDist)) {
        best       = lm;
        bestDist   = d;
        bestTier   = lm.tier;
        bestSegIdx = i;
      }
    }
  }

  return best ? { lm: best, segIndex: bestSegIdx } : null;
}

module.exports = { generateInstructions, ALL_LANDMARK_NAMES };
