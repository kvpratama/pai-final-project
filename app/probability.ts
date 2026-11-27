export type Patient = { recovered: boolean };
export type Treatment = 'A' | 'B';
export type TrialParameters = {
  initialPatientsPerTreatment: number;
  onlinePatients: number;
  lockedPatients: number;
  rateLow: number;
  rateHigh: number;
};
export type Trial = {
  seed: number;
  parameters: TrialParameters;
  trueRateA: number;
  trueRateB: number;
  initialA: Patient[];
  initialB: Patient[];
  onlineA: Patient[];
  onlineB: Patient[];
  lockedA: Patient[];
  lockedB: Patient[];
};
export type OnlineDecision = {
  patientNumber: number;
  treatment: Treatment;
  outcome: Patient;
  sampledRateA?: number;
  sampledRateB?: number;
  posteriorMeanA: number;
  posteriorMeanB: number;
};
export type PolicyDecision = Omit<OnlineDecision, 'patientNumber' | 'outcome'>;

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
    parameters: { ...parameters },
    trueRateA,
    trueRateB,
    initialA: patients(parameters.initialPatientsPerTreatment, trueRateA),
    initialB: patients(parameters.initialPatientsPerTreatment, trueRateB),
    onlineA: patients(parameters.onlinePatients, trueRateA),
    onlineB: patients(parameters.onlinePatients, trueRateB),
    lockedA: patients(parameters.lockedPatients, trueRateA),
    lockedB: patients(parameters.lockedPatients, trueRateB),
  };
}

export function seededUniform(seed: number, patientNumber: number, treatment: Treatment): number {
  const treatmentSalt = treatment === 'A' ? 0x243f6a88 : 0x85a308d3;
  const decisionSeed = (seed ^ Math.imul(patientNumber + 1, 0x9e3779b1) ^ treatmentSalt) >>> 0;
  return mulberry32(decisionSeed)();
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

export function drawFromGrid(weights: number[], random: number): number {
  let cumulative = 0;
  const target = Math.min(Math.max(random, 0), 1 - Number.EPSILON);
  for (let index = 0; index < weights.length; index += 1) {
    cumulative += weights[index];
    if (target < cumulative) return index / (weights.length - 1);
  }
  return 1;
}

export function chooseTreatment(
  recoveredA: number,
  totalA: number,
  recoveredB: number,
  totalB: number,
  weightsA: number[],
  weightsB: number[],
  randomA: number,
  randomB: number,
): PolicyDecision {
  const posteriorMeanA = (recoveredA + 1) / (totalA + 2);
  const posteriorMeanB = (recoveredB + 1) / (totalB + 2);
  const sampledRateA = drawFromGrid(weightsA, randomA);
  const sampledRateB = drawFromGrid(weightsB, randomB);
  const treatment: Treatment = sampledRateA === sampledRateB
    ? totalA === totalB ? 'A' : totalA < totalB ? 'A' : 'B'
    : sampledRateA > sampledRateB ? 'A' : 'B';
  return {
    treatment,
    posteriorMeanA,
    posteriorMeanB,
    sampledRateA,
    sampledRateB,
  };
}

export function chanceABetter(recoveredA: number, totalA: number, recoveredB: number, totalB: number): number {
  return probabilityABetter(posteriorWeights(recoveredA, totalA), posteriorWeights(recoveredB, totalB));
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

export function confidenceScore(confidence: number, guessWasCorrect: boolean): number {
  const observedChance = guessWasCorrect ? confidence : 1 - confidence;
  return observedChance === 0 ? Number.NEGATIVE_INFINITY : Math.log10(observedChance);
}
