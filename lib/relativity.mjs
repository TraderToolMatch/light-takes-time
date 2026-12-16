// Speeds are fractions of c. There is no inertial observer at beta = 1.
export const MAX_BETA = 0.9999;
export const EARTH_YEARS = 10;

export function clockRate(beta) {
  if (!(beta >= 0 && beta < 1)) throw new RangeError('Speed must be below light speed');
  return Math.sqrt((1 - beta) * (1 + beta));
}

// theta is the direction TO a distant source, measured from the bow.
// The half-angle form stays accurate near both poles. Azimuth is unchanged.
export function apparentAngle(theta, beta) {
  const scale = clockRate(beta) / (1 + beta);
  return 2 * Math.atan2(scale * Math.sin(theta / 2), Math.cos(theta / 2));
}

export function compareClocks(beta, years = EARTH_YEARS) {
  const rate = clockRate(beta);
  return { earth: years, ship: years * rate, gamma: 1 / rate, distance: years * beta };
}

// A straight cruise between endpoints at rest in one idealised Earth frame.
// Light-seconds travelled are our common position coordinate across cameras.
export const CRUISE_BETA = 0.9999;
const rate = clockRate(CRUISE_BETA);
export function flightClocks(lightSeconds) {
  const earth = lightSeconds / CRUISE_BETA;
  return {earth, ship: earth * rate};
}

export function flightProgressRate(clock) {
  return clock === 'earth' ? CRUISE_BETA : CRUISE_BETA / rate;
}
