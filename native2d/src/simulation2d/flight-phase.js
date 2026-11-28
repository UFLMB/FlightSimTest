export const FLIGHT_PHASES = Object.freeze({
  GROUND: "ground",
  TAKEOFF_ROLL: "takeoff-roll",
  CLIMB: "climb",
  CRUISE: "cruise",
  DESCENT: "descent",
  APPROACH: "approach",
  FLARE: "flare",
  ROLLOUT: "rollout",
  STALL: "stall",
  BELLY_STRIKE: "belly-strike"
});

const AIRBORNE_PHASES = new Set([
  FLIGHT_PHASES.CLIMB,
  FLIGHT_PHASES.CRUISE,
  FLIGHT_PHASES.DESCENT,
  FLIGHT_PHASES.APPROACH,
  FLIGHT_PHASES.FLARE,
  FLIGHT_PHASES.STALL
]);

/**
 * Classifies the current longitudinal flight condition.
 * previousPhase is used only to distinguish a landing rollout from a takeoff roll.
 * This is derived telemetry: it never changes the authoritative aircraft state.
 */
export function classifyFlightPhase(state, previousPhase = FLIGHT_PHASES.GROUND) {
  if (state.bellyStrike) return FLIGHT_PHASES.BELLY_STRIKE;

  if (state.onGround) {
    if (state.touchdown || AIRBORNE_PHASES.has(previousPhase)) {
      return Math.abs(state.vx) > 1 ? FLIGHT_PHASES.ROLLOUT : FLIGHT_PHASES.GROUND;
    }
    if (Math.abs(state.vx) > 1) {
      return state.throttle > 0.1 ? FLIGHT_PHASES.TAKEOFF_ROLL : FLIGHT_PHASES.ROLLOUT;
    }
    return FLIGHT_PHASES.GROUND;
  }

  if (state.stallWarning || (state.stallSeverity ?? 0) >= 0.7) return FLIGHT_PHASES.STALL;
  if (state.altitude <= 8 && state.vy < -0.5) return FLIGHT_PHASES.FLARE;
  if (state.altitude <= 120 && state.vy < -0.5) return FLIGHT_PHASES.APPROACH;
  if (state.vy > 0.8) return FLIGHT_PHASES.CLIMB;
  if (state.vy < -0.8) return FLIGHT_PHASES.DESCENT;
  return FLIGHT_PHASES.CRUISE;
}
