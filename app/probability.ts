export type Patient = { recovered: boolean };
export type TrialParameters = {
  patientsShown: number;
  lockedPatients: number;
  rateLow: number;
  rateHigh: number;
};
export type Trial = {
  seed: number;
  trueRateA: number;
  trueRateB: number;
  shownA: Patient[];
  shownB: Patient[];
  lockedA: Patient[];
  lockedB: Patient[];
};

function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTrial(seed: number, parameters: TrialParameters): Trial {
  const random = mulberry32(seed);
  const rate = () => parameters.rateLow + random() * (parameters.rateHigh - parameters.rateLow);
  const trueRateA = rate();
  const trueRateB = rate();
  const patients = (count: number, chance: number): Patient[] =>
    Array.from({ length: count }, () => ({ recovered: random() < chance }));

  return {
    seed,
    trueRateA,
    trueRateB,
    shownA: patients(parameters.patientsShown, trueRateA),
    shownB: patients(parameters.patientsShown, trueRateB),
    lockedA: patients(parameters.lockedPatients, trueRateA),
    lockedB: patients(parameters.lockedPatients, trueRateB),
  };
}

export function recoveryCount(patients: Patient[]): number {
  return patients.filter(patient => patient.recovered).length;
}

export function posteriorWeights(recovered: number, total: number, points = 1001): number[] {
  const logs = Array.from({ length: points }, (_, index) => {
    const p = index / (points - 1);
    const successPart = recovered === 0 ? 0 : recovered * Math.log(p);
    const failurePart = total === recovered ? 0 : (total - recovered) * Math.log(1 - p);
    return successPart + failurePart;
  });
  const maximum = Math.max(...logs);
  const weights = logs.map(value => Math.exp(value - maximum));
  const sum = weights.reduce((accumulator, value) => accumulator + value, 0);
  return weights.map(value => value / sum);
}

export function probabilityABetter(weightsA: number[], weightsB: number[]): number {
  let cumulativeB = 0;
  let probability = 0;
  for (let index = 0; index < weightsA.length; index += 1) {
    probability += weightsA[index] * (cumulativeB + weightsB[index] / 2);
    cumulativeB += weightsB[index];
  }
  return probability;
}

export function chanceABetter(recoveredA: number, totalA: number, recoveredB: number, totalB: number): number {
  return probabilityABetter(posteriorWeights(recoveredA, totalA), posteriorWeights(recoveredB, totalB));
}

export function posteriorCurve(shownA: Patient[], shownB: Patient[]): Array<{ patients: number; chance: number }> {
  let recoveredA = 0;
  let recoveredB = 0;
  const result = [{ patients: 0, chance: 0.5 }];
  for (let index = 0; index < shownA.length; index += 1) {
    if (shownA[index].recovered) recoveredA += 1;
    if (shownB[index].recovered) recoveredB += 1;
    result.push({
      patients: index + 1,
      chance: chanceABetter(recoveredA, index + 1, recoveredB, index + 1),
    });
  }
  return result;
}

export function predictiveChance(recovered: number, total: number, bayesian: boolean): number {
  return bayesian ? (recovered + 1) / (total + 2) : total === 0 ? 0.5 : recovered / total;
}

export function log10Score(chance: number, outcomes: Patient[]): number {
  let score = 0;
  for (const outcome of outcomes) {
    const observedChance = outcome.recovered ? chance : 1 - chance;
    if (observedChance === 0) return Number.NEGATIVE_INFINITY;
    score += Math.log10(observedChance);
  }
  return score;
}

export function confidenceScore(confidence: number, leaderWasBetter: boolean): number {
  const observedChance = leaderWasBetter ? confidence : 1 - confidence;
  return observedChance === 0 ? Number.NEGATIVE_INFINITY : Math.log10(observedChance);
}
