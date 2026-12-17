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
export const CRUISE_BETA = MAX_BETA;
export const CRUISE_SPEEDS = [0.5, 0.9, 0.99, CRUISE_BETA];

// Each completed leg ends at an absolute distance in light-seconds.
// Only the untravelled part is projected at a newly selected speed.
export function flightClocks(lightSeconds, beta = CRUISE_BETA, legs = []) {
  let earth = 0, ship = 0, start = 0;
  for (const leg of legs) {
    const end = Math.min(leg.end, lightSeconds);
    const seconds = (end - start) / leg.beta;
    earth += seconds;
    ship += seconds * clockRate(leg.beta);
    start = end;
    if (start >= lightSeconds) return { earth, ship };
  }
  const seconds = (lightSeconds - start) / beta;
  return { earth: earth + seconds, ship: ship + seconds * clockRate(beta) };
}

export function flightProgressRate(clock, beta = CRUISE_BETA) {
  return clock === 'earth' ? beta : beta / clockRate(beta);
}
