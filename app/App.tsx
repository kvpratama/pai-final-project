import { useMemo, useState } from 'react';
import { FaUserCheck, FaUserTimes } from 'react-icons/fa';
import Swal from 'sweetalert2';
import {
  CartesianGrid,
  Label,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import styled, { createGlobalStyle } from 'styled-components';
import parameterDefaults from './parameterDefaults.json';
import planningExample from './planningExample.json';
import {
  chanceABetter,
  confidenceScore,
  createTrial,
  log10Score,
  posteriorWeights,
  predictiveChance,
  recoveryCount,
  type Patient,
  type Trial,
  type TrialParameters,
} from './probability';

const GlobalStyle = createGlobalStyle`
  * { box-sizing: border-box; }
  body { margin: 0; background: #f4f7fb; color: #17253d; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 18px; }
  button, input { font: inherit; }
  button:focus-visible, input:focus-visible { outline: 3px solid #f4a340; outline-offset: 3px; }
  a { color: #075e9b; }
  .swal2-title, .swal2-html-container, .swal2-confirm, .swal2-cancel { font-size: 18px !important; }
`;

const Page = styled.main`max-width: 1100px; margin: 0 auto; padding: 28px 22px 48px; @media (max-width: 600px) { padding: 16px 14px 32px; }`;
const Header = styled.header`display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; flex-wrap: wrap;`;
const Brand = styled.div`font-size: 18px; font-weight: 800; letter-spacing: .04em; color: #075e9b; text-transform: uppercase;`;
const NewTrialButton = styled.button`border: 1px solid #9bb5cc; border-radius: 10px; color: #15466d; background: white; padding: 11px 15px; font-weight: 700; cursor: pointer; &:hover { background: #eaf3fa; }`;
const Panel = styled.section`background: white; border: 1px solid #d8e1ea; border-radius: 18px; padding: 28px; box-shadow: 0 8px 24px rgba(20, 49, 76, .05); @media (max-width: 600px) { padding: 20px 16px; }`;
const Eyebrow = styled.p`margin: 0 0 8px; color: #42617c; font-weight: 700; font-size: 16px;`;
const Title = styled.h1`font-size: clamp(28px, 5vw, 42px); line-height: 1.12; margin: 0 0 18px; color: #123958;`;
const H2 = styled.h2`font-size: 25px; margin: 28px 0 12px; color: #123958;`;
const H3 = styled.h3`font-size: 20px; margin: 0 0 12px; color: #123958;`;
const Lead = styled.p`font-size: 20px; line-height: 1.55; max-width: 760px; margin: 0 0 18px;`;
const Copy = styled.p`line-height: 1.6; max-width: 800px; margin: 12px 0;`;
const Muted = styled.p`color: #40566b; line-height: 1.55;`;
const Badge = styled.span`display: inline-flex; align-items: center; background: #e7f5ee; border: 1px solid #80c09a; color: #155d36; border-radius: 999px; padding: 5px 11px; font-size: 16px; font-weight: 800;`;
const StepTop = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 18px;`;
const StepTrack = styled.div`height: 10px; background: #e3eaf1; border-radius: 99px; overflow: hidden; margin: 0 0 26px;`;
const StepFill = styled.div<{ $percent: number }>`height: 100%; width: ${p => p.$percent}%; background: #1178b5; transition: width .2s ease;`;
const Actions = styled.div`display: flex; justify-content: space-between; gap: 12px; margin-top: 28px; flex-wrap: wrap;`;
const Primary = styled.button`border: 0; border-radius: 10px; color: white; background: #075e9b; padding: 12px 20px; font-weight: 800; cursor: pointer; &:hover { background: #064c7d; } &:disabled { background: #a9b7c4; cursor: not-allowed; }`;
const Secondary = styled.button`border: 1px solid #9bb5cc; border-radius: 10px; color: #15466d; background: white; padding: 11px 18px; font-weight: 700; cursor: pointer; &:hover { background: #eaf3fa; } &:disabled { color: #75899a; cursor: not-allowed; }`;
const Grid = styled.div`display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; @media(max-width: 700px) { grid-template-columns: 1fr; }`;
const InfoCard = styled.div`background: #f7fafc; border: 1px solid #d8e1ea; border-radius: 14px; padding: 18px;`;
const SliderRow = styled.div`margin: 22px 0; label { display: block; font-weight: 700; margin-bottom: 9px; } input { width: 100%; accent-color: #075e9b; }`;
const BigNumber = styled.div`font-size: clamp(38px, 8vw, 62px); font-weight: 850; color: #075e9b; line-height: 1.05;`;
const PatientGrid = styled.div`display: grid; grid-template-columns: repeat(auto-fill, minmax(54px, 1fr)); gap: 9px; margin: 14px 0;`;
const PatientTile = styled.div<{ $recovered: boolean }>`min-height: 62px; border-radius: 10px; display: grid; place-content: center; gap: 2px; text-align: center; border: 1px solid ${p => p.$recovered ? '#7ab998' : '#d49782'}; background: ${p => p.$recovered ? '#eaf6ef' : '#fcf0ed'}; color: ${p => p.$recovered ? '#155d36' : '#79351f'}; font-size: 16px; svg { margin: 0 auto; }`;
const ChartBox = styled.div`width: 100%; height: 340px; margin: 12px 0 22px; @media(max-width: 600px) { height: 300px; }`;
const Formula = styled.pre`white-space: pre-wrap; overflow-wrap: anywhere; background: #f2f6fa; padding: 16px; border-radius: 10px; font: 17px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; color: #163c59;`;
const List = styled.ul`line-height: 1.65; padding-left: 24px;`;
const HistoryRow = styled.div`display: grid; grid-template-columns: 1fr auto auto; gap: 12px; border-top: 1px solid #d8e1ea; padding: 12px 0; @media(max-width: 600px) { grid-template-columns: 1fr; gap: 4px; }`;
const Choice = styled.label<{ $selected: boolean }>`display: flex; align-items: center; gap: 10px; padding: 15px; border: 2px solid ${p => p.$selected ? '#075e9b' : '#cad7e2'}; border-radius: 12px; cursor: pointer; background: ${p => p.$selected ? '#edf7fd' : 'white'}; font-weight: 750; input { width: 20px; height: 20px; accent-color: #075e9b; }`;

type HistoryItem = { seed: number; guess: number; bayes: number; actualBetter: boolean | null };
const stepNames = ['The question', 'Set up the world', 'Meet the first patients', 'Your guess', 'The model story', 'How sure?', 'Decide', 'Locked test set', 'What it means'];
const countWord = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const percent = (value: number) => `${Math.round(value * 100)}%`;
const displayScore = (value: number) => Number.isFinite(value) ? value.toFixed(2) : '−∞';

function countSeries(patients: Patient[]) {
  return recoveryCount(patients);
}

function PatientPanel({ label, patients }: { label: string; patients: Patient[] }) {
  const recovered = recoveryCount(patients);
  return <InfoCard>
    <H3>{label}: {recovered} of {patients.length} recovered (simulated)</H3>
    <PatientGrid role="img" aria-label={`${label}: ${patients.length} simulated patients; ${recovered} recovered and ${patients.length - recovered} did not recover`}>
      {patients.map((patient, index) => <PatientTile key={`${label}-${index}`} $recovered={patient.recovered} aria-label={`Patient ${index + 1}: ${patient.recovered ? 'recovered' : 'did not recover'}`}>
        {patient.recovered ? <FaUserCheck aria-hidden="true" size={22} /> : <FaUserTimes aria-hidden="true" size={22} />}
        <span>{patient.recovered ? 'Recovered' : 'Not recovered'}</span>
      </PatientTile>)}
    </PatientGrid>
    <Muted>Simulated. Each patient outcome is generated for this trial.</Muted>
  </InfoCard>;
}

export default function App() {
  const [step, setStep] = useState(0);
  const [parameters, setParameters] = useState<TrialParameters>({
    patientsShown: parameterDefaults.patientsShown.default,
    lockedPatients: parameterDefaults.lockedPatients.default,
    rateLow: parameterDefaults.rateLow.default,
    rateHigh: parameterDefaults.rateHigh.default,
  });
  const [trial, setTrial] = useState<Trial | null>(null);
  const [guess, setGuess] = useState(0.6);
  const [guessLocked, setGuessLocked] = useState(false);
  const [choice, setChoice] = useState<'A' | 'B' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const aCount = trial ? recoveryCount(trial.shownA) : 0;
  const bCount = trial ? recoveryCount(trial.shownB) : 0;
  const leader: 'A' | 'B' | 'tie' = aCount === bCount ? 'tie' : aCount > bCount ? 'A' : 'B';
  const weightsA = useMemo(() => trial ? posteriorWeights(aCount, trial.shownA.length, parameterDefaults.gridPoints) : [], [trial, aCount]);
  const weightsB = useMemo(() => trial ? posteriorWeights(bCount, trial.shownB.length, parameterDefaults.gridPoints) : [], [trial, bCount]);
  const chanceA = trial ? chanceABetter(aCount, trial.shownA.length, bCount, trial.shownB.length) : 0.5;
  const bayesConfidence = leader === 'B' ? 1 - chanceA : chanceA;
  const curve = useMemo(() => trial ? trial.shownA.map((_, index) => {
    const seen = index + 1;
    const seenA = trial.shownA.slice(0, seen);
    const seenB = trial.shownB.slice(0, seen);
    const hitsA = recoveryCount(seenA);
    const hitsB = recoveryCount(seenB);
    return { patients: seen, chance: (hitsA < hitsB ? 1 - chanceABetter(hitsA, seen, hitsB, seen) : chanceABetter(hitsA, seen, hitsB, seen)) * 100 };
  }) : [], [trial]);
  const density = useMemo(() => trial ? Array.from({ length: parameterDefaults.gridPoints }, (_, index) => ({
    p: index / (parameterDefaults.gridPoints - 1),
    A: weightsA[index] * (parameterDefaults.gridPoints - 1),
    B: weightsB[index] * (parameterDefaults.gridPoints - 1),
  })) : [], [trial, weightsA, weightsB]);

  function launchTrial() {
    const seed = Math.floor(Math.random() * 1000000);
    setTrial(createTrial(seed, parameters));
    setGuess(0.6);
    setGuessLocked(false);
    setChoice(null);
    setRevealed(false);
    setStep(2);
  }

  async function startNewTrial() {
    if (trial && !revealed) {
      const answer = await Swal.fire({
        title: 'Start a new simulated trial?',
        text: 'Your current trial and its still-locked test set will be replaced.',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Start new trial',
        cancelButtonText: 'Keep this trial',
        confirmButtonColor: '#075e9b',
      });
      if (!answer.isConfirmed) return;
    }
    launchTrial();
  }

  async function openLockedSet() {
    if (!trial || !choice || revealed) return;
    const answer = await Swal.fire({
      title: 'Open the locked test set?',
      text: 'You can open it only once for this trial. Your choice is now committed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Commit choice and open',
      cancelButtonText: 'Go back',
      confirmButtonColor: '#075e9b',
    });
    if (!answer.isConfirmed) return;
    const better: boolean | null = trial.trueRateA === trial.trueRateB ? null : leader === 'A' ? trial.trueRateA > trial.trueRateB : leader === 'B' ? trial.trueRateB > trial.trueRateA : null;
    setRevealed(true);
    setStep(7);
    setHistory(previous => [...previous, { seed: trial.seed, guess, bayes: bayesConfidence, actualBetter: better }]);
  }

  function back() {
    if (step > 0) setStep(current => current - 1);
  }

  function next() {
    if (step === 0) setStep(1);
    else if (step === 1) launchTrial();
    else if (step === 3 && !guessLocked) return;
    else if (step === 6 && !revealed) return;
    else if (step < 8) setStep(current => current + 1);
  }

  const currentPatients = choice === 'A' ? trial?.lockedA ?? [] : trial?.lockedB ?? [];
  const otherPatients = choice === 'A' ? trial?.lockedB ?? [] : trial?.lockedA ?? [];
  const selectedCount = choice ? recoveryCount(currentPatients) : 0;
  const otherCount = choice ? recoveryCount(otherPatients) : 0;
  const testChanceBayes = choice === 'A'
    ? predictiveChance(aCount, trial?.shownA.length ?? 0, true)
    : predictiveChance(bCount, trial?.shownB.length ?? 0, true);
  const testChanceMl = choice === 'A'
    ? predictiveChance(aCount, trial?.shownA.length ?? 0, false)
    : predictiveChance(bCount, trial?.shownB.length ?? 0, false);
  const mlScore = log10Score(testChanceMl, currentPatients);
  const bayesScore = log10Score(testChanceBayes, currentPatients);
  const leaderWasBetter = trial && leader !== 'tie'
    ? leader === 'A' ? trial.trueRateA > trial.trueRateB : trial.trueRateB > trial.trueRateA
    : null;
  const exampleBayes = chanceABetter(planningExample.recoveriesA, planningExample.patientsA, planningExample.recoveriesB, planningExample.patientsB);

  return <>
    <GlobalStyle />
    <Page>
      <Header>
        <Brand>Probability for AI · Final project</Brand>
        <NewTrialButton type="button" onClick={() => trial ? void startNewTrial() : setStep(1)}>Start new simulated trial</NewTrialButton>
      </Header>
      <Panel>
        <StepTop>
          <Eyebrow>Step {step + 1} of 9 · {stepNames[step]}</Eyebrow>
          {step > 0 && <Badge>Learning tool · simulated</Badge>}
        </StepTop>
        <StepTrack aria-hidden="true"><StepFill $percent={(step + 1) / 9 * 100} /></StepTrack>

        {step === 0 && <>
          <Title>How sure should we be?</Title>
          <Lead>After seeing <em>n</em> patients on each of two treatments, how sure should we be about which treatment is better?</Lead>
          <Copy>In this activity, “how sure” means the probability that the treatment with more recoveries in the first group really has the higher recovery chance.</Copy>
          <InfoCard><H3>The model’s story</H3><Copy>Each patient on A recovers independently with a hidden chance pA. Each patient on B recovers independently with a hidden chance pB. The two chances stay the same during one simulated trial.</Copy></InfoCard>
          <Copy><strong>Everything here is simulated.</strong> This is a learning tool, not medical advice.</Copy>
          <Copy>Data: simulated patient outcomes generated in this app for each trial; no external dataset.</Copy>
        </>}

        {step === 1 && <>
          <Title>Set up the world</Title>
          <Lead>Choose the parameters for your next simulated trial. Changing them here will not change a trial that is already running.</Lead>
          <Grid>
            <SliderRow><label htmlFor="shown">Patients shown per treatment: <strong>{parameters.patientsShown}</strong></label><input id="shown" type="range" min={parameterDefaults.patientsShown.min} max={parameterDefaults.patientsShown.max} step={parameterDefaults.patientsShown.step} value={parameters.patientsShown} aria-valuetext={`${parameters.patientsShown} patients per treatment`} onChange={event => setParameters(value => ({ ...value, patientsShown: Number(event.target.value) }))} /></SliderRow>
            <SliderRow><label htmlFor="locked">Patients in the locked test set: <strong>{parameters.lockedPatients}</strong></label><input id="locked" type="range" min={parameterDefaults.lockedPatients.min} max={parameterDefaults.lockedPatients.max} step={parameterDefaults.lockedPatients.step} value={parameters.lockedPatients} aria-valuetext={`${parameters.lockedPatients} patients in the locked test set`} onChange={event => setParameters(value => ({ ...value, lockedPatients: Number(event.target.value) }))} /></SliderRow>
            <SliderRow><label htmlFor="low">Lowest possible true recovery rate: <strong>{percent(parameters.rateLow)}</strong></label><input id="low" type="range" min={parameterDefaults.rateLow.min} max={parameterDefaults.rateLow.max} step={parameterDefaults.rateLow.step} value={parameters.rateLow} aria-valuetext={`${percent(parameters.rateLow)} lowest rate`} onChange={event => setParameters(value => ({ ...value, rateLow: Math.min(Number(event.target.value), value.rateHigh - 0.1) }))} /></SliderRow>
            <SliderRow><label htmlFor="high">Highest possible true recovery rate: <strong>{percent(parameters.rateHigh)}</strong></label><input id="high" type="range" min={parameterDefaults.rateHigh.min} max={parameterDefaults.rateHigh.max} step={parameterDefaults.rateHigh.step} value={parameters.rateHigh} aria-valuetext={`${percent(parameters.rateHigh)} highest rate`} onChange={event => setParameters(value => ({ ...value, rateHigh: Math.max(Number(event.target.value), value.rateLow + 0.1) }))} /></SliderRow>
          </Grid>
          <Copy>At the default range, each hidden true rate is drawn independently and uniformly from 0 to 1. This matches the model’s flat prior. Narrowing the range changes what kinds of worlds can occur.</Copy>
          {trial && <Muted>The current trial keeps its original settings. Starting a new trial uses the values above.</Muted>}
          <Copy><strong>Simulated:</strong> new true rates and patient outcomes are generated when you start a trial. The seed shown on the next screen can replay this round.</Copy>
        </>}

        {step === 2 && trial && <>
          <Title>Meet the first {trial.shownA.length} patients</Title>
          <Copy>These first patients are the only outcomes you may use to compare the treatments. The rest are still locked.</Copy>
          <Copy><strong>Simulated trial #{trial.seed}</strong> · outcomes below are simulated.</Copy>
          <Grid><PatientPanel label="Treatment A" patients={trial.shownA} /><PatientPanel label="Treatment B" patients={trial.shownB} /></Grid>
          <InfoCard style={{ marginTop: 18 }}><H3>What the first group says</H3>{leader === 'tie' ? <Copy>The groups are tied on recoveries. For the probability calculation, we will report the chance that A’s recovery rate is higher than B’s.</Copy> : <Copy>Treatment {leader} is leading with more recoveries in these {trial.shownA.length} simulated patients.</Copy>}</InfoCard>
        </>}

        {step === 3 && trial && <>
          <Title>Your guess before the model</Title>
          <Lead>Before you see the model’s answer, how sure are you that {leader === 'tie' ? 'A has the higher recovery chance' : `the leading treatment (${leader}) has the higher recovery chance`}?</Lead>
          <SliderRow><label htmlFor="guess">Your confidence: <strong>{percent(guess)}</strong></label><input id="guess" type="range" min="0.5" max="1" step="0.01" value={guess} disabled={guessLocked} aria-valuetext={`${percent(guess)} confident`} onChange={event => setGuess(Number(event.target.value))} /></SliderRow>
          <Copy>Locking your guess before seeing the model lets you compare your first impression with its answer.</Copy>
          {guessLocked && <InfoCard><H3>Your guess is locked for this trial</H3><Copy>You chose {percent(guess)} confidence. It will stay fixed while you see the model’s answer.</Copy></InfoCard>}
          {!guessLocked && <Primary type="button" onClick={() => setGuessLocked(true)}>Lock in my guess</Primary>}
        </>}

        {step === 4 && trial && <>
          <Title>The model’s story</Title>
          <Lead>The same two parameters, pA and pB, describe each treatment’s recovery chance during this simulated trial.</Lead>
          <Copy>For one treatment with s recoveries among k patients, the likelihood says how well a proposed recovery chance p fits the observed outcomes:</Copy>
          <Formula>L(p) = p^s × (1 − p)^(k − s)</Formula>
          <Grid>
            <InfoCard><H3>Maximum likelihood baseline</H3><Copy>Choose the p that makes the observed data most likely: p̂ = s ÷ k. This gives one best guess. It cannot say how sure we are.</Copy></InfoCard>
            <InfoCard><H3>Bayes with a flat prior</H3><Copy>Before seeing patients, every p from 0 to 1 is treated as equally believable. After seeing outcomes, belief is proportional to the likelihood. That gives a Beta(s + 1, k − s + 1) belief.</Copy></InfoCard>
          </Grid>
          <H2>Belief about each recovery chance</H2>
          <Copy>The curves show the updated belief across possible p values. A dashed vertical line marks the maximum-likelihood guess. The peak is the best-fitting value; a wider curve means more uncertainty.</Copy>
          <div role="img" aria-label="Belief curves for the recovery chances of treatments A and B, with maximum-likelihood estimates shown as dashed vertical lines">
            <ChartBox><ResponsiveContainer width="100%" height="100%"><LineChart data={density} margin={{ top: 18, right: 20, bottom: 36, left: 30 }}>
              <CartesianGrid stroke="#dce5ec" strokeDasharray="4 4" /><XAxis dataKey="p" type="number" domain={[0, 1]} tick={{ fontSize: 16 }} tickFormatter={value => Number(value).toFixed(1)}><Label value="Recovery chance p" position="insideBottom" offset={-24} fontSize={16} /></XAxis>
              <YAxis tick={{ fontSize: 16 }}><Label value="Belief density" angle={-90} position="insideLeft" fontSize={16} /></YAxis><Tooltip contentStyle={{ fontSize: 16 }} itemStyle={{ fontSize: 16 }} labelStyle={{ fontSize: 16 }} formatter={(value: number) => value.toFixed(2)} labelFormatter={value => `p = ${Number(value).toFixed(3)}`} /><Legend wrapperStyle={{ fontSize: 16 }} />
              <Line name="A belief" dataKey="A" type="monotone" stroke="#0877b9" strokeWidth={3} dot={false} /><Line name="B belief" dataKey="B" type="monotone" stroke="#a34f16" strokeWidth={3} strokeDasharray="8 5" dot={false} />
              <ReferenceLine x={aCount / trial.shownA.length} stroke="#075e9b" strokeDasharray="3 4" label={{ value: `Max likelihood A: ${percent(aCount / trial.shownA.length)}`, position: 'insideTopLeft', fontSize: 16 }} />
              <ReferenceLine x={bCount / trial.shownB.length} stroke="#8b4315" strokeDasharray="3 4" label={{ value: `Max likelihood B: ${percent(bCount / trial.shownB.length)}`, position: 'insideTopRight', fontSize: 16 }} />
            </LineChart></ResponsiveContainer></ChartBox>
          </div>
          <Copy>For the baseline, a rate at 0 or 1 is possible. If the locked test later contains an outcome it said could not happen, its score is −∞: that prediction was overconfident.</Copy>
        </>}

        {step === 5 && trial && <>
          <Title>How sure?</Title>
          <Lead>Bayes estimates the probability that the treatment leading in the first group truly has the higher recovery chance.</Lead>
          <Grid>
            <InfoCard><Eyebrow>Bayes with a flat prior</Eyebrow><BigNumber>{percent(bayesConfidence)}</BigNumber><Copy>chance that {leader === 'tie' ? 'A has a higher recovery chance than B' : `the leader (${leader}) really is better`}, under the model’s story</Copy></InfoCard>
            <InfoCard><Eyebrow>Your guess, locked before the model</Eyebrow><BigNumber>{percent(guess)}</BigNumber><Copy>You can compare your guess with Bayes’s answer. Neither number guarantees what would happen in another group of patients.</Copy></InfoCard>
          </Grid>
          <InfoCard style={{ marginTop: 18 }}><H3>Maximum likelihood</H3><Copy>It picks {leader === 'tie' ? 'A on a tie-break for the action' : `treatment ${leader}`} because it has more observed recoveries. It gives a best-fit rate, but cannot state how sure it is.</Copy></InfoCard>
          <H2>How the answer changed as patients arrived</H2>
          <Copy>Each point uses only the first patients seen so far. When B leads, the chart shows the chance B is better; on a tie, it shows the chance A is better.</Copy>
          <div role="img" aria-label="Bayesian confidence after each pair of simulated patients, with a coin-flip reference and your locked guess">
            <ChartBox><ResponsiveContainer width="100%" height="100%"><LineChart data={curve} margin={{ top: 16, right: 20, bottom: 36, left: 20 }}>
              <CartesianGrid stroke="#dce5ec" strokeDasharray="4 4" /><XAxis dataKey="patients" tick={{ fontSize: 16 }}><Label value="Patients seen per treatment" position="insideBottom" offset={-24} fontSize={16} /></XAxis><YAxis domain={[0, 100]} tick={{ fontSize: 16 }} tickFormatter={value => `${value}%`}><Label value="How sure the leader is better" angle={-90} position="insideLeft" fontSize={16} /></YAxis><Tooltip contentStyle={{ fontSize: 16 }} itemStyle={{ fontSize: 16 }} labelStyle={{ fontSize: 16 }} formatter={(value: number) => `${value.toFixed(1)}%`} /><Legend wrapperStyle={{ fontSize: 16 }} />
              <ReferenceLine y={50} stroke="#4d6375" strokeDasharray="5 5" label={{ value: 'Coin flip', position: 'insideTopRight', fontSize: 16 }} /><ReferenceLine y={guess * 100} stroke="#914400" strokeDasharray="3 4" label={{ value: `Your guess: ${percent(guess)}`, position: 'insideBottomRight', fontSize: 16 }} />
              <Line name="Bayes confidence" dataKey="chance" stroke="#0877b9" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart></ResponsiveContainer></ChartBox>
          </div>
          <Formula>P(pA &gt; pB | data) = sum over pA of beliefA(pA) × [beliefB below pA + half of beliefB at pA]</Formula>
          <Copy>The app uses a deterministic grid of {parameterDefaults.gridPoints.toLocaleString()} points from 0 to 1, then normalizes likelihood values into belief weights. It does not sample parameter values, so this calculation is repeatable.</Copy>
        </>}

        {step === 6 && trial && <>
          <Title>Decide</Title>
          <Lead>Choose which treatment you would give to the remaining {trial.lockedA.length} simulated patients.</Lead>
          <Copy>Your choice is your decision for this round. The locked group stays hidden until you commit.</Copy>
          <Grid>
            {(['A', 'B'] as const).map(treatment => <Choice key={treatment} $selected={choice === treatment}><input type="radio" name="treatment" value={treatment} checked={choice === treatment} disabled={revealed} onChange={() => setChoice(treatment)} />Choose treatment {treatment} for all {trial.lockedA.length} remaining patients</Choice>)}
          </Grid>
          <InfoCard style={{ marginTop: 20 }}><H3>Before you open the test set</H3><Copy>You will see the hidden true rates and outcomes simulated under both treatments. Then you can compare your choice and the models’ predictions.</Copy></InfoCard>
          <Actions><span /><Primary type="button" disabled={!choice || revealed} onClick={() => void openLockedSet()}>{revealed ? 'Test set already opened' : 'Commit choice and open the locked test set'}</Primary></Actions>
        </>}

        {step === 7 && trial && revealed && choice && <>
          <Title>The locked test set is open</Title>
          <Copy><strong>Simulated trial #{trial.seed}.</strong> These test outcomes were locked until you committed your choice. This set can only be opened once.</Copy>
          <Grid>
            <InfoCard><Eyebrow>Hidden true rate · simulated</Eyebrow><BigNumber>{percent(trial.trueRateA)}</BigNumber><Copy>Treatment A</Copy></InfoCard>
            <InfoCard><Eyebrow>Hidden true rate · simulated</Eyebrow><BigNumber>{percent(trial.trueRateB)}</BigNumber><Copy>Treatment B</Copy></InfoCard>
          </Grid>
          <InfoCard style={{ marginTop: 18 }}><H3>Was your leader truly better?</H3>{leader === 'tie' ? <Copy>The first group was tied, so there was no single leader to score for this question. This round is skipped for the “how sure” score.</Copy> : <Copy>{leaderWasBetter ? `Yes. The leading treatment (${leader}) had the higher hidden recovery rate.` : `No. The leading treatment (${leader}) did not have the higher hidden recovery rate.`} This comparison is part of the simulation.</Copy>}</InfoCard>
          <H2>Simulated outcomes in the locked test set</H2>
          <Copy>Your choice, {choice}, had {selectedCount} recoveries; the other treatment had {otherCount}. Both sets are simulated outcomes for the same simulated patients, so they are only possible outcomes in this model.</Copy>
          <div role="img" aria-label={`Simulated locked test set outcomes: treatment ${choice} had ${selectedCount} recoveries; the other treatment had ${otherCount}`}>
            <ChartBox><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ treatment: `Your choice ${choice}`, recovered: selectedCount }, { treatment: `Other treatment ${choice === 'A' ? 'B' : 'A'}`, recovered: otherCount }]} margin={{ top: 22, right: 20, bottom: 42, left: 20 }}>
              <CartesianGrid stroke="#dce5ec" strokeDasharray="4 4" /><XAxis dataKey="treatment" tick={{ fontSize: 16 }}><Label value="Treatment" position="insideBottom" offset={-28} fontSize={16} /></XAxis><YAxis domain={[0, trial.lockedA.length]} tick={{ fontSize: 16 }}><Label value="Recovered out of locked patients" angle={-90} position="insideLeft" fontSize={16} /></YAxis><Tooltip contentStyle={{ fontSize: 16 }} itemStyle={{ fontSize: 16 }} labelStyle={{ fontSize: 16 }} /><Bar dataKey="recovered" name="Recoveries (simulated)" fill="#0877b9" label={{ position: 'top', fontSize: 16 }} />
            </BarChart></ResponsiveContainer></ChartBox>
          </div>
          <H2>Predicting the locked patients</H2>
          <Copy>Each model predicted a recovery chance using only the first {trial.shownA.length} patients on the treatment you chose. Score is the log₁₀ likelihood of the locked outcomes; higher is better. “Per patient” divides by {trial.lockedA.length} to compare rounds of different sizes.</Copy>
          <Grid>
            <InfoCard><H3>Bayes score</H3><BigNumber style={{ fontSize: 38 }}>{displayScore(bayesScore)}</BigNumber><Copy>{displayScore(bayesScore / trial.lockedA.length)} per patient · predicted chance {percent(testChanceBayes)}</Copy></InfoCard>
            <InfoCard><H3>Maximum-likelihood score</H3><BigNumber style={{ fontSize: 38 }}>{displayScore(mlScore)}</BigNumber><Copy>{displayScore(mlScore / trial.lockedA.length)} per patient · predicted chance {percent(testChanceMl)}</Copy>{!Number.isFinite(mlScore) && <Copy><strong>−∞:</strong> the model said this could not happen, and it did. That is overconfident.</Copy>}</InfoCard>
          </Grid>
          {leader !== 'tie' && leaderWasBetter !== null && <>
            <H2>Scoring “how sure”</H2>
            <Copy>For the yes-or-no fact “was the leader truly better?”, score the stated confidence with log₁₀ likelihood. Higher is better. Ties are skipped.</Copy>
            <Grid><InfoCard><H3>Bayes confidence score</H3><Copy>{displayScore(confidenceScore(bayesConfidence, leaderWasBetter))}</Copy></InfoCard><InfoCard><H3>Your guess score</H3><Copy>{displayScore(confidenceScore(guess, leaderWasBetter))}</Copy></InfoCard></Grid>
          </>}
        </>}

        {step === 8 && trial && revealed && <>
          <Title>What it means</Title>
          <Lead>This round is one example of reasoning about uncertainty. It is not a guarantee about future patients.</Lead>
          <List>
            <li>A probability answer describes uncertainty under a model’s story and assumptions.</li>
            <li>A small number of patients can leave substantial uncertainty, even when one treatment leads.</li>
            <li>A simulated test result is one possible outcome. Real decisions need real evidence and expert guidance.</li>
          </List>
          <InfoCard><H3>Your guess and Bayes</H3><Copy>Your locked guess was {percent(guess)}. Bayes estimated {percent(bayesConfidence)} that {leader === 'tie' ? 'A had a higher recovery chance' : `the leader (${leader}) was better`} under this model.</Copy></InfoCard>
          <H2>Planning example</H2>
          <Copy>{planningExample.label}: if A has {planningExample.recoveriesA} recoveries out of {planningExample.patientsA} and B has {planningExample.recoveriesB} out of {planningExample.patientsB}, Bayes with the flat prior gives about {percent(exampleBayes)} chance that A’s recovery rate is higher. The made-up example is for explaining the calculation, not observed data.</Copy>
          <H2>This session</H2>
          {history.length === 0 ? <Copy>No completed rounds yet.</Copy> : history.map((item, index) => <HistoryRow key={`${item.seed}-${index}`}><span>Simulated trial #{item.seed}</span><span>Guess {percent(item.guess)} · Bayes {percent(item.bayes)}</span><span>{item.actualBetter === null ? 'Tie / skipped' : item.actualBetter ? 'Leader truly better' : 'Leader not better'}</span></HistoryRow>)}
          <InfoCard style={{ marginTop: 18 }}><H3>About this activity</H3><Copy>The outcomes are simulated in this app, and session history clears when the page reloads. This activity is educational, not medical advice. Keep learning about probability, evidence, and decision-making under uncertainty.</Copy><Copy>Data: simulated patient outcomes generated in this app for each trial; no external dataset.</Copy></InfoCard>
          <InfoCard style={{ marginTop: 18 }}><H3>AI-use note for your submission</H3><Copy>AI helped implement the interface, simulation and probability calculations from the student’s SPECS.md. The student chose the project question, guess, model, locked test set, simulation settings, and educational purpose. Review this description and edit it if your account of the work needs more detail.</Copy></InfoCard>
        </>}

        <Actions>
          <Secondary type="button" onClick={back} disabled={step === 0}>Back</Secondary>
          {step !== 6 && <Primary type="button" onClick={next} disabled={(step === 3 && !guessLocked) || (step === 7 && !revealed) || (step === 8)}>{step === 8 ? 'Finished' : step === 0 ? 'Start' : step === 1 ? 'Start simulated trial' : step === 3 && !guessLocked ? 'Lock in your guess to continue' : 'Next'}</Primary>}
          {step === 8 && <Primary type="button" onClick={() => void startNewTrial()}>Try again</Primary>}
        </Actions>
        {trial && <Copy><strong>What just happened:</strong> {step === 0 ? 'You are learning to describe uncertainty with a probability model.' : step === 1 ? 'These parameters set up the next simulated round.' : step === 2 ? 'You have seen only the first patients; the locked test set is still hidden.' : step === 3 ? guessLocked ? 'Your first impression is recorded before the model answer.' : 'Your first impression is ready to lock before seeing the model.' : step === 4 ? 'The model turns a story about recovery chances into beliefs about the parameters.' : step === 5 ? 'Bayes gives a probability for this model; maximum likelihood gives only a best-fit value.' : step === 6 ? 'Your treatment choice is waiting for you to commit.' : step === 7 ? 'The locked outcomes are open and have been scored once.' : 'You have compared your guess, the model, and one simulated test result.'}</Copy>}
      </Panel>
    </Page>
  </>;
}
