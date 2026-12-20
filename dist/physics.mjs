// All velocities are measured relative to the selected scene's laboratory frame.
export const C = 299792458;
export const MU = 3.986004418e14;
export const EARTH_RADIUS = 6371000;
export const MAX_BETA = 1 - 1e-8;
export const MAX_SPEED = C * MAX_BETA;

export function relativity(speed) {
  if (!Number.isFinite(speed) || speed < 0 || speed >= C) {
    throw new RangeError('A massive clock requires a finite speed 0 ≤ v < c.');
  }
  const beta = speed / C;
  const rate = Math.sqrt((1 - beta) * (1 + beta));
  // Rationalization avoids losing tiny differences when sqrt(1-β²) rounds to 1.
  const deficit = beta * beta / (1 + rate);
  const gammaExcess = deficit / rate;
  return { beta, rate, deficit, gamma: 1 / rate, gammaExcess };
}

export function circularSpeed(altitudeKm) {
  if (!Number.isFinite(altitudeKm) || altitudeKm < 0) throw new RangeError('Invalid altitude.');
  return Math.sqrt(MU / (EARTH_RADIUS + altitudeKm * 1000));
}

export function circularAltitude(speed) {
  if (!Number.isFinite(speed) || speed <= 0) throw new RangeError('Invalid orbital speed.');
  return (MU / (speed * speed) - EARTH_RADIUS) / 1000;
}

export function orbitalPeriod(altitudeKm) {
  return 2 * Math.PI * (EARTH_RADIUS + altitudeKm * 1000) / circularSpeed(altitudeKm);
}

export function newClock() {
  return { reference: 0, lag: 0, lagCorrection: 0, proper: 0, properCorrection: 0, nullElapsed: 0 };
}

function compensatedAdd(clock, field, correction, increment) {
  const y = increment - clock[correction];
  const total = clock[field] + y;
  clock[correction] = (total - clock[field]) - y;
  clock[field] = total;
}

export function advance(clock, dt, speed, massless = false) {
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Invalid time step.');
  clock.reference += dt;
  if (massless) {
    // No photon rest frame or Lorentz factor is evaluated here.
    clock.nullElapsed += dt;
    return;
  }
  const f = relativity(speed);
  compensatedAdd(clock, 'lag', 'lagCorrection', dt * f.deficit);
  compensatedAdd(clock, 'proper', 'properCorrection', dt * f.rate);
}
