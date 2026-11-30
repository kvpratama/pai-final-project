import { useMemo, useState } from 'react';
import { FaUserCheck, FaUserTimes } from 'react-icons/fa';
import Swal from 'sweetalert2';
import {
  Bar,
  BarChart,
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
} from 'recharts';
import styled, { createGlobalStyle } from 'styled-components';
import parameterDefaults from './parameterDefaults.json';
import planningExample from './planningExample.json';
import {
  chanceABetter,
  chooseTreatment,
  confidenceScore,
  createTrial,
  log10Score,
  posteriorWeights,
  predictiveChance,
  recoveryCount,
  seededUniform,
  type OnlineDecision,
  type Patient,
  type PolicyDecision,
  type Trial,
  type TrialParameters,
  type Treatment,
} from './probability';

const GlobalStyle = createGlobalStyle`
  * { box-sizing: border-box; }
  body { margin: 0; background: #f4f7fb; color: #17253d; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 18px; }
  button, input { font: inherit; }
  button:focus-visible, input:focus-visible { outline: 3px solid #f4a340; outline-offset: 3px; }
  .swal2-title, .swal2-html-container, .swal2-confirm, .swal2-cancel { font-size: 18px !important; }
`;

const Page = styled.main`max-width: 1100px; margin: 0 auto; padding: 28px 22px 48px; @media (max-width: 600px) { padding: 16px 14px 32px; }`;
const Header = styled.header`display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; flex-wrap: wrap;`;
const Brand = styled.div`font-size: 18px; font-weight: 800; letter-spacing: .04em; color: #075e9b; text-transform: uppercase;`;
const HeaderTopic = styled.div`font-size: 16px; font-weight: 750; color: #123958; text-align: right;`;
const Panel = styled.section`background: white; border: 1px solid #d8e1ea; border-radius: 18px; padding: 28px; box-shadow: 0 8px 24px rgba(20, 49, 76, .05); @media (max-width: 600px) { padding: 20px 16px; }`;
const Eyebrow = styled.p`margin: 0 0 8px; color: #42617c; font-weight: 700; font-size: 16px;`;
const Title = styled.h1`font-size: clamp(28px, 5vw, 42px); line-height: 1.12; margin: 0 0 18px; color: #123958;`;
const H2 = styled.h2`font-size: 25px; margin: 28px 0 12px; color: #123958;`;
const H3 = styled.h3`font-size: 20px; margin: 0 0 12px; color: #123958;`;
const Lead = styled.p`font-size: 20px; line-height: 1.55; max-width: 820px; margin: 0 0 18px;`;
const Copy = styled.p`line-height: 1.6; max-width: 850px; margin: 12px 0;`;
const Muted = styled.p`color: #40566b; line-height: 1.55;`;
const Badge = styled.span`display: inline-flex; align-items: center; background: #fff4cc; border: 1px solid #e4bd55; color: #5c4500; border-radius: 999px; padding: 5px 11px; font-size: 16px; font-weight: 800;`;
const StepTop = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 18px;`;
const StepTrack = styled.div`height: 10px; background: #e3eaf1; border-radius: 99px; overflow: hidden; margin: 0 0 26px;`;
const StepFill = styled.div<{ $percent: number }>`height: 100%; width: ${p => p.$percent}%; background: #1178b5; transition: width .2s ease;`;
const Actions = styled.div`display: flex; justify-content: space-between; gap: 12px; margin-top: 28px; flex-wrap: wrap;`;
const ActionGroup = styled.div`display: flex; gap: 12px; margin-left: auto; flex-wrap: wrap;`;
const Primary = styled.button`border: 0; border-radius: 10px; color: white; background: #075e9b; padding: 12px 20px; font-weight: 800; cursor: pointer; &:hover { background: #064c7d; } &:disabled { background: #a9b7c4; cursor: not-allowed; }`;
const Secondary = styled.button`border: 1px solid #9bb5cc; border-radius: 10px; color: #15466d; background: white; padding: 11px 18px; font-weight: 700; cursor: pointer; &:hover { background: #eaf3fa; } &:disabled { color: #75899a; cursor: not-allowed; }`;
const Grid = styled.div`display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; @media(max-width: 700px) { grid-template-columns: 1fr; }`;
const InfoCard = styled.div`background: #f7fafc; border: 1px solid #d8e1ea; border-radius: 14px; padding: 18px;`;
const TreatmentSummary = styled(InfoCard)<{ $treatment: Treatment }>`border: 2px solid ${p => p.$treatment === 'A' ? '#007f78' : '#a34f16'}; background: ${p => p.$treatment === 'A' ? '#eaf7f5' : '#fff5ec'}; h3 { color: ${p => p.$treatment === 'A' ? '#00645f' : '#843f12'}; }`;
const TreatmentButton = styled.button<{ $treatment: Treatment }>`border: 0; border-radius: 10px; color: white; background: ${p => p.$treatment === 'A' ? '#007f78' : '#a34f16'}; padding: 12px 20px; font-weight: 800; cursor: pointer; &:hover { background: ${p => p.$treatment === 'A' ? '#00645f' : '#843f12'}; }`;
const TreatmentHighlight = styled.strong<{ $treatment: Treatment }>`color: ${p => p.$treatment === 'A' ? '#007f78' : '#a34f16'};`;
const SliderRow = styled.div`margin: 22px 0; label { display: block; font-weight: 700; margin-bottom: 9px; } input { width: 100%; accent-color: #075e9b; }`;
const BigNumber = styled.div`font-size: clamp(38px, 8vw, 62px); font-weight: 850; color: #075e9b; line-height: 1.05;`;
const ChartBox = styled.div`width: 100%; height: 340px; margin: 12px 0 22px; @media(max-width: 600px) { height: 300px; }`;
const Formula = styled.pre`white-space: pre-wrap; overflow-wrap: anywhere; background: #f2f6fa; padding: 16px; border-radius: 10px; font: 17px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; color: #163c59;`;
const List = styled.ul`line-height: 1.65; padding-left: 24px;`;
const Choice = styled.label<{ $selected: boolean }>`display: flex; align-items: flex-start; gap: 11px; padding: 16px; border: 2px solid ${p => p.$selected ? '#075e9b' : '#cad7e2'}; border-radius: 12px; cursor: pointer; background: ${p => p.$selected ? '#edf7fd' : 'white'}; font-weight: 750; input { width: 20px; height: 20px; flex: 0 0 auto; accent-color: #075e9b; }`;
const HistoryRow = styled.div`display: grid; grid-template-columns: 1fr auto auto; gap: 12px; border-top: 1px solid #d8e1ea; padding: 12px 0; @media(max-width: 600px) { grid-template-columns: 1fr; gap: 4px; }`;
const DecisionRow = styled.div`display: grid; grid-template-columns: 80px 1fr 1fr; gap: 10px; border-top: 1px solid #d8e1ea; padding: 9px 0; align-items: center; @media(max-width: 600px) { grid-template-columns: 1fr 1fr; }`;
const DecisionButtons = styled.div`display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px;`;

type HistoryItem = { seed: number; guessTreatment: Treatment; guess: number; bayes: number; correct: boolean | null };
const stepNames = ['The question', 'Set up the world', 'Online decisions', 'Your final guess', 'How sure?', 'Decide for the locked group', 'Open the locked test set', 'What it means'];
const percent = (value: number) => `${Math.round(value * 100)}%`;
const displayScore = (value: number) => Number.isFinite(value) ? value.toFixed(2) : '−∞';
const treatmentName = (treatment: Treatment) => `Treatment ${treatment}`;

function OnlineBeliefChart({
  density,
  meanA,
  meanB,
  latest,
}: {
  density: Array<{ p: number; A: number; B: number }>;
  meanA: number;
  meanB: number;
  latest: PolicyDecision | OnlineDecision | null;
}) {
  return <div role="img" aria-label={`Beta belief curves for treatments A and B. Current posterior means are ${percent(meanA)} and ${percent(meanB)}.${latest?.sampledRateA === undefined ? '' : ` Thompson sampled ${percent(latest.sampledRateA)} for A and ${percent(latest.sampledRateB ?? 0)} for B.`}`}>
    <ChartBox><ResponsiveContainer width="100%" height="100%"><LineChart data={density} margin={{ top: 18, right: 22, bottom: 36, left: 30 }}>
      <CartesianGrid stroke="#dce5ec" strokeDasharray="4 4" />
      <XAxis dataKey="p" type="number" domain={[0, 1]} tick={{ fontSize: 16 }} tickFormatter={value => Number(value).toFixed(1)}><Label value="Recovery chance p" position="insideBottom" offset={-24} fontSize={16} /></XAxis>
      <YAxis tick={{ fontSize: 16 }}><Label value="Belief density" angle={-90} position="insideLeft" fontSize={16} /></YAxis>
      <Tooltip contentStyle={{ fontSize: 16 }} itemStyle={{ fontSize: 16 }} labelStyle={{ fontSize: 16 }} formatter={(value: number) => value.toFixed(2)} labelFormatter={value => `p = ${Number(value).toFixed(3)}`} />
      <Legend wrapperStyle={{ fontSize: 16 }} />
      <Line name="A belief" dataKey="A" type="monotone" stroke="#007f78" strokeWidth={3} dot={false} />
      <Line name="B belief" dataKey="B" type="monotone" stroke="#a34f16" strokeWidth={3} strokeDasharray="8 5" dot={false} />
      <ReferenceLine x={meanA} stroke="#007f78" strokeDasharray="4 4" label={{ value: `A mean ${percent(meanA)}`, position: 'insideTopLeft', fontSize: 16 }} />
      <ReferenceLine x={meanB} stroke="#8b4315" strokeDasharray="4 4" label={{ value: `B mean ${percent(meanB)}`, position: 'insideTopRight', fontSize: 16 }} />
      {latest?.sampledRateA !== undefined && <>
        <ReferenceLine x={latest.sampledRateA} stroke="#007f78" label={{ value: `A draw ${percent(latest.sampledRateA)}`, position: 'insideBottomLeft', fontSize: 16 }} />
        <ReferenceLine x={latest.sampledRateB ?? 0} stroke="#8b4315" label={{ value: `B draw ${percent(latest.sampledRateB ?? 0)}`, position: 'insideBottomRight', fontSize: 16 }} />
      </>}
    </LineChart></ResponsiveContainer></ChartBox>
  </div>;
}

export default function App() {
  const [step, setStep] = useState(0);
  const [parameters, setParameters] = useState<TrialParameters>({
    onlinePatients: parameterDefaults.onlinePatients.default,
    lockedPatients: parameterDefaults.lockedPatients.default,
    rateLow: parameterDefaults.rateLow.default,
    rateHigh: parameterDefaults.rateHigh.default,
  });
  const [trial, setTrial] = useState<Trial | null>(null);
  const [onlineDecisions, setOnlineDecisions] = useState<OnlineDecision[]>([]);
  const [recommendation, setRecommendation] = useState<PolicyDecision | null>(null);
  const [guessTreatment, setGuessTreatment] = useState<Treatment | null>(null);
  const [guess, setGuess] = useState(0.6);
  const [guessLocked, setGuessLocked] = useState(false);
  const [choice, setChoice] = useState<Treatment | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const decisionsA = onlineDecisions.filter(decision => decision.treatment === 'A');
  const decisionsB = onlineDecisions.filter(decision => decision.treatment === 'B');
  const onlineCountA = decisionsA.length;
  const onlineCountB = decisionsB.length;
  const onlineRecoveredA = decisionsA.filter(decision => decision.outcome.recovered).length;
  const onlineRecoveredB = decisionsB.filter(decision => decision.outcome.recovered).length;
  const countA = onlineCountA;
  const countB = onlineCountB;
  const recoveredA = onlineRecoveredA;
  const recoveredB = onlineRecoveredB;
  const meanA = (recoveredA + 1) / (countA + 2);
  const meanB = (recoveredB + 1) / (countB + 2);
  const weightsA = useMemo(() => posteriorWeights(recoveredA, countA, parameterDefaults.gridPoints), [recoveredA, countA]);
  const weightsB = useMemo(() => posteriorWeights(recoveredB, countB, parameterDefaults.gridPoints), [recoveredB, countB]);
  const chanceA = chanceABetter(recoveredA, countA, recoveredB, countB);
  const bayesConfidence = guessTreatment === 'B' ? 1 - chanceA : chanceA;
  const density = useMemo(() => Array.from({ length: parameterDefaults.gridPoints }, (_, index) => ({
    p: index / (parameterDefaults.gridPoints - 1),
    A: weightsA[index] * (parameterDefaults.gridPoints - 1),
    B: weightsB[index] * (parameterDefaults.gridPoints - 1),
  })), [weightsA, weightsB]);
  const latestDecision = onlineDecisions.length > 0 ? onlineDecisions[onlineDecisions.length - 1] : null;
  const displayedDraw = recommendation ?? latestDecision;
  const overrides = onlineDecisions.filter(decision => decision.treatment !== decision.recommendedTreatment).length;
  const onlineComplete = Boolean(trial && onlineDecisions.length >= trial.parameters.onlinePatients);
  const exampleBayes = chanceABetter(planningExample.recoveriesA, planningExample.patientsA, planningExample.recoveriesB, planningExample.patientsB);

  function launchTrial() {
    const seed = Math.floor(Math.random() * 1000000);
    setTrial(createTrial(seed, parameters));
    setOnlineDecisions([]);
    setRecommendation(null);
    setGuessTreatment(null);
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

  function requestRecommendation() {
    if (!trial || recommendation || onlineDecisions.length >= trial.parameters.onlinePatients) return;
    const currentA = onlineDecisions.filter(decision => decision.treatment === 'A');
    const currentB = onlineDecisions.filter(decision => decision.treatment === 'B');
    const currentRecoveredA = currentA.filter(decision => decision.outcome.recovered).length;
    const currentRecoveredB = currentB.filter(decision => decision.outcome.recovered).length;
    const index = onlineDecisions.length;
    setRecommendation(chooseTreatment(
      currentRecoveredA,
      currentA.length,
      currentRecoveredB,
      currentB.length,
      posteriorWeights(currentRecoveredA, currentA.length, parameterDefaults.gridPoints),
      posteriorWeights(currentRecoveredB, currentB.length, parameterDefaults.gridPoints),
      seededUniform(trial.seed, index, 'A'),
      seededUniform(trial.seed, index, 'B'),
    ));
  }

  function assignNextPatient(assignedTreatment: Treatment) {
    if (!trial || !recommendation) return;
    setOnlineDecisions(current => {
      if (current.length >= trial.parameters.onlinePatients) return current;
      const assignedCount = current.filter(decision => decision.treatment === assignedTreatment).length;
      const outcomes = assignedTreatment === 'A' ? trial.onlineA : trial.onlineB;
      const nextDecision: OnlineDecision = {
        ...recommendation,
        treatment: assignedTreatment,
        recommendedTreatment: recommendation.treatment,
        patientNumber: current.length + 1,
        outcome: outcomes[assignedCount],
      };
      return [...current, nextDecision];
    });
    setRecommendation(null);
  }

  async function openLockedSet() {
    if (!trial || !choice || !guessTreatment || !guessLocked || revealed) return;
    const answer = await Swal.fire({
      title: 'Open the locked test set?',
      text: 'You can open it only once for this trial. Your treatment choice is now committed.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Commit choice and open',
      cancelButtonText: 'Go back',
      confirmButtonColor: '#075e9b',
    });
    if (!answer.isConfirmed) return;
    const rateGuess = guessTreatment === 'A' ? trial.trueRateA : trial.trueRateB;
    const otherRate = guessTreatment === 'A' ? trial.trueRateB : trial.trueRateA;
    const correct = rateGuess === otherRate ? null : rateGuess > otherRate;
    setRevealed(true);
    setStep(6);
    setHistory(previous => [...previous, { seed: trial.seed, guessTreatment, guess, bayes: bayesConfidence, correct }]);
  }

  function next() {
    if (step === 0) setStep(1);
    else if (step === 1 && trial) setStep(2);
    else if (step === 1) launchTrial();
    else if (step === 2 && onlineComplete) setStep(3);
    else if (step === 3 && guessLocked) setStep(4);
    else if (step === 4) setStep(5);
    else if (step === 6 && revealed) setStep(7);
  }

  function back() {
    if (step > 0) setStep(current => current - 1);
  }

  const selectedOutcomes = choice === 'A' ? trial?.lockedA ?? [] : trial?.lockedB ?? [];
  const otherOutcomes = choice === 'A' ? trial?.lockedB ?? [] : trial?.lockedA ?? [];
  const selectedRecoveries = choice === 'A' ? recoveredA : recoveredB;
  const selectedTotal = choice === 'A' ? countA : countB;
  const selectedCount = recoveryCount(selectedOutcomes);
  const otherCount = recoveryCount(otherOutcomes);
  const testChanceBayes = predictiveChance(selectedRecoveries, selectedTotal, true);
  const testChanceMl = predictiveChance(selectedRecoveries, selectedTotal, false);
  const mlScore = log10Score(testChanceMl, selectedOutcomes);
  const bayesScore = log10Score(testChanceBayes, selectedOutcomes);
  const guessCorrect = trial && guessTreatment
    ? (guessTreatment === 'A' ? trial.trueRateA > trial.trueRateB : trial.trueRateB > trial.trueRateA)
    : false;

  return <>
    <GlobalStyle />
    <Page>
      <Header>
        <Brand>Probability for AI · Final project</Brand>
        <HeaderTopic>Decision-making under uncertainty (DMU)</HeaderTopic>
      </Header>
      <Panel>
        <StepTop>
          <Eyebrow>Step {step + 1} of {stepNames.length} · {stepNames[step]}</Eyebrow>
          {step > 0 && <Badge>Learning tool · simulated</Badge>}
        </StepTop>
        <StepTrack aria-hidden="true"><StepFill $percent={(step + 1) / stepNames.length * 100} /></StepTrack>

        {step === 0 && <>
          <Title>How sure should we be?</Title>
          <Lead>As we choose treatments for patients one at a time, how can we learn which treatment has the higher recovery chance?</Lead>
          <Copy>Start with no patient outcomes and a flat prior: every recovery chance is equally plausible. For each patient, Thompson sampling recommends a treatment; you can follow its advice or choose the other treatment. The simulated outcome then updates beliefs. After the online decisions, make a final guess about which treatment is better and compare it with a Bayesian probability.</Copy>
          <InfoCard><H3>The model’s story</H3><Copy>Each patient on A recovers independently with a hidden chance pA. Each patient on B recovers independently with a hidden chance pB. These chances stay the same during one simulated trial.</Copy></InfoCard>
          <Copy><strong>Everything here is simulated.</strong> This is a learning tool, not medical advice.</Copy>
          <Copy>Data: simulated patient outcomes generated in this app for each trial; no external dataset.</Copy>
        </>}

        {step === 1 && <>
          <Title>Set up the world</Title>
          <Lead>Choose the parameters for the next simulated trial. These values will not change a trial already in progress.</Lead>
          <Grid>
            <SliderRow><label htmlFor="online">Online patients assigned in sequence: <strong>{parameters.onlinePatients}</strong></label><input id="online" type="range" min={parameterDefaults.onlinePatients.min} max={parameterDefaults.onlinePatients.max} step={parameterDefaults.onlinePatients.step} value={parameters.onlinePatients} aria-valuetext={`${parameters.onlinePatients} online patients`} onChange={event => setParameters(value => ({ ...value, onlinePatients: Number(event.target.value) }))} /></SliderRow>
            <SliderRow><label htmlFor="locked">Patients in the locked test set: <strong>{parameters.lockedPatients}</strong></label><input id="locked" type="range" min={parameterDefaults.lockedPatients.min} max={parameterDefaults.lockedPatients.max} step={parameterDefaults.lockedPatients.step} value={parameters.lockedPatients} aria-valuetext={`${parameters.lockedPatients} patients in the locked test set`} onChange={event => setParameters(value => ({ ...value, lockedPatients: Number(event.target.value) }))} /></SliderRow>
            <SliderRow><label htmlFor="low">Lowest possible true recovery rate: <strong>{percent(parameters.rateLow)}</strong></label><input id="low" type="range" min={parameterDefaults.rateLow.min} max={parameterDefaults.rateLow.max} step={parameterDefaults.rateLow.step} value={parameters.rateLow} aria-valuetext={`${percent(parameters.rateLow)} lowest rate`} onChange={event => setParameters(value => ({ ...value, rateLow: Math.min(Number(event.target.value), value.rateHigh - 0.1) }))} /></SliderRow>
            <SliderRow><label htmlFor="high">Highest possible true recovery rate: <strong>{percent(parameters.rateHigh)}</strong></label><input id="high" type="range" min={parameterDefaults.rateHigh.min} max={parameterDefaults.rateHigh.max} step={parameterDefaults.rateHigh.step} value={parameters.rateHigh} aria-valuetext={`${percent(parameters.rateHigh)} highest rate`} onChange={event => setParameters(value => ({ ...value, rateHigh: Math.max(Number(event.target.value), value.rateLow + 0.1) }))} /></SliderRow>
          </Grid>
          <Copy>At the default range, each hidden true rate is drawn independently and uniformly from 0 to 1. That matches the flat prior. Narrowing the range changes which worlds can occur.</Copy>
          <Copy><strong>Simulated:</strong> each trial gets new hidden rates and outcomes. The same seed and parameters reproduce the same round.</Copy>
        </>}

        {step === 2 && trial && <>
          <Title>Online decisions with Thompson sampling</Title>
          <Lead>Simulated patient {Math.min(onlineDecisions.length + 1, trial.parameters.onlinePatients)} of {trial.parameters.onlinePatients} · Thompson sampling recommends from the flat prior and online outcomes so far.</Lead>
          <H2>Current Beta beliefs</H2>
          <Copy>At the start, both beliefs are the flat Beta(1, 1) prior. The first Beta number is recoveries + 1; the second is non-recoveries + 1. Each simulated outcome updates only the belief for the treatment that received that patient. Dashed markers show the current means; solid markers show Thompson sampling’s latest draws.</Copy>
          <OnlineBeliefChart density={density} meanA={meanA} meanB={meanB} latest={displayedDraw} />
          <Grid style={{ margin: '20px 0' }}>
            <TreatmentSummary $treatment="A"><H3>Treatment A</H3><Copy>{onlineCountA} patients assigned in this simulated round · {recoveredA} recovered (simulated)</Copy><Copy>Current belief: <strong>Beta({recoveredA + 1}, {onlineCountA - recoveredA + 1})</strong></Copy><Copy>Posterior mean estimate: <strong>{percent(meanA)}</strong></Copy></TreatmentSummary>
            <TreatmentSummary $treatment="B"><H3>Treatment B</H3><Copy>{onlineCountB} patients assigned in this simulated round · {recoveredB} recovered (simulated)</Copy><Copy>Current belief: <strong>Beta({recoveredB + 1}, {onlineCountB - recoveredB + 1})</strong></Copy><Copy>Posterior mean estimate: <strong>{percent(meanB)}</strong></Copy></TreatmentSummary>
          </Grid>
          {recommendation ? <InfoCard aria-live="polite">
            <H3>Thompson recommends {treatmentName(recommendation.treatment)} · patient {onlineDecisions.length + 1}</H3>
            <Copy>It drew <TreatmentHighlight $treatment="A">{percent(recommendation.sampledRateA ?? 0)} for A</TreatmentHighlight> and <TreatmentHighlight $treatment="B">{percent(recommendation.sampledRateB ?? 0)} for B</TreatmentHighlight>. The larger draw points to {recommendation.treatment}.</Copy>
            <Copy>Choose Treatment A or Treatment B. The simulated outcome appears after you choose.</Copy>
          </InfoCard> : latestDecision ? <InfoCard aria-live="polite">
            <H3>Patient {latestDecision.patientNumber} · simulated result</H3>
            <Copy>Thompson recommended {treatmentName(latestDecision.recommendedTreatment)}; you assigned this patient to {treatmentName(latestDecision.treatment)}{latestDecision.treatment === latestDecision.recommendedTreatment ? ' by following the recommendation' : ' instead'}.</Copy>
            <Copy>Outcome: <strong>{latestDecision.outcome.recovered ? 'Recovered' : 'Not recovered'}</strong>. That outcome updates only treatment {latestDecision.treatment}’s belief.</Copy>
          </InfoCard> : <InfoCard><H3>Ready for patient 1</H3><Copy>Ask Thompson sampling for a recommendation, then choose whether to follow it. The simulated outcome will update the treatment you assign.</Copy></InfoCard>}
          {!onlineComplete && <DecisionButtons>
            {!recommendation ? <Primary type="button" onClick={requestRecommendation}>Get Thompson’s recommendation</Primary> : <>
              <TreatmentButton type="button" $treatment="A" onClick={() => assignNextPatient('A')}>Treatment A</TreatmentButton>
              <TreatmentButton type="button" $treatment="B" onClick={() => assignNextPatient('B')}>Treatment B</TreatmentButton>
            </>}
          </DecisionButtons>}
          {onlineComplete && <InfoCard style={{ marginTop: 20 }}><H3>Online round complete</H3><Copy>All {trial.parameters.onlinePatients} patients have been assigned. Your final guess comes next, before the app shows its probability answer.</Copy></InfoCard>}
          {onlineDecisions.length > 0 && <>
            <H2>Patients so far</H2>
            {onlineDecisions.map(decision => <DecisionRow key={decision.patientNumber}><strong>#{decision.patientNumber}</strong><span>Assigned {decision.treatment}{decision.treatment === decision.recommendedTreatment ? ' · followed advice' : ` · Thompson suggested ${decision.recommendedTreatment}`}</span><span>{decision.outcome.recovered ? <><FaUserCheck aria-hidden="true" /> Recovered</> : <><FaUserTimes aria-hidden="true" /> Not recovered</>} · simulated</span></DecisionRow>)}
          </>}
        </>}

        {step === 3 && trial && <>
          <Title>Your final guess</Title>
          <Lead>After {onlineDecisions.length} online decisions, which treatment do you think has the higher true recovery rate?</Lead>
          <Grid>
            {(['A', 'B'] as const).map(treatment => <Choice key={treatment} $selected={guessTreatment === treatment}><input type="radio" name="guessTreatment" value={treatment} checked={guessTreatment === treatment} disabled={guessLocked} onChange={() => setGuessTreatment(treatment)} /><span>{treatmentName(treatment)} has the higher recovery rate</span></Choice>)}
          </Grid>
          <SliderRow><label htmlFor="guess">How sure are you? <strong>{percent(guess)}</strong></label><input id="guess" type="range" min="0.5" max="1" step="0.01" value={guess} disabled={guessLocked} aria-valuetext={`${percent(guess)} confident`} onChange={event => setGuess(Number(event.target.value))} /></SliderRow>
          <Copy>Lock your treatment and confidence before seeing the model’s final probability. This records your judgment after making online decisions.</Copy>
          {guessLocked ? <InfoCard><H3>Your final guess is locked</H3><Copy>You chose {treatmentName(guessTreatment ?? 'A')} at {percent(guess)} confidence.</Copy></InfoCard> : <Primary type="button" disabled={!guessTreatment} onClick={() => setGuessLocked(true)}>Lock my final guess</Primary>}
        </>}

        {step === 4 && trial && guessTreatment && <>
          <Title>How sure?</Title>
          <Lead>The model’s answer uses all online outcomes and the flat prior, after your final guess was locked.</Lead>
          <Grid>
            <InfoCard><Eyebrow>Probability A has the higher true rate</Eyebrow><BigNumber>{percent(chanceA)}</BigNumber><Copy>P(pA &gt; pB | online outcomes + flat prior)</Copy></InfoCard>
            <InfoCard><Eyebrow>Probability B has the higher true rate</Eyebrow><BigNumber>{percent(1 - chanceA)}</BigNumber><Copy>P(pB &gt; pA | online outcomes + flat prior)</Copy></InfoCard>
          </Grid>
          <Grid style={{ marginTop: 18 }}>
            <InfoCard><Eyebrow>Your final guess</Eyebrow><H3>{treatmentName(guessTreatment)} is better · {percent(guess)} confidence</H3><Copy>Bayes assigns {percent(bayesConfidence)} probability to the treatment you chose.</Copy></InfoCard>
            <InfoCard><Eyebrow>Maximum-likelihood estimates</Eyebrow><Copy>A: {countA === 0 ? 'no patients assigned; rate not estimated' : `${percent(recoveredA / countA)} from ${countA} assigned`}.</Copy><Copy>B: {countB === 0 ? 'no patients assigned; rate not estimated' : `${percent(recoveredB / countB)} from ${countB} assigned`}.</Copy><Copy>Maximum likelihood gives best-fit values, not a probability for which treatment is better.</Copy></InfoCard>
          </Grid>
          <H2>Final Beta beliefs</H2>
          <Copy>The mean markers show the average of each treatment’s current belief. The width of each curve shows uncertainty under the model.</Copy>
          <OnlineBeliefChart density={density} meanA={meanA} meanB={meanB} latest={null} />
          <InfoCard>
            <H3>How these probabilities are calculated</H3>
            <Copy>The online outcomes and flat prior give each treatment a Beta belief: A is Beta({recoveredA + 1}, {countA - recoveredA + 1}) and B is Beta({recoveredB + 1}, {countB - recoveredB + 1}). The app spreads each belief across 1,001 possible recovery rates from 0 to 1, with a normalized weight at each rate.</Copy>
            <Copy>To find the chance A is better, for each possible A rate the app adds up the weights for B rates below it, multiplies by the weight for that A rate, then adds those products across all A rates. Grid ties are split equally between A and B.</Copy>
            <Formula aria-label="Probability A is better is the sum of A's rate weights times the cumulative B weights below each A rate, with half the tie weight. Probability B is better is one minus probability A is better.">P(A &gt; B) ≈ Σⱼ wA(j) × [Σᵢ&lt;ⱼ wB(i) + ½wB(j)]{'\n'}P(B &gt; A) = 1 − P(A &gt; B)</Formula>
            <Copy>The two displayed probabilities add to 100%. This is a deterministic grid approximation, so the same outcomes give the same answer.</Copy>
          </InfoCard>
        </>}

        {step === 5 && trial && <>
          <Title>Decide for the locked group</Title>
          <Lead>Choose which treatment to give the remaining {trial.parameters.lockedPatients} simulated patients.</Lead>
          <Copy>Your final guess was {guessTreatment ? treatmentName(guessTreatment) : 'not recorded'}; your action can match it or differ.</Copy>
          <Grid>
            {(['A', 'B'] as const).map(treatment => <Choice key={treatment} $selected={choice === treatment}><input type="radio" name="treatment" value={treatment} checked={choice === treatment} disabled={revealed} onChange={() => setChoice(treatment)} /><span>Choose {treatmentName(treatment)} for all {trial.parameters.lockedPatients} remaining patients</span></Choice>)}
          </Grid>
          <InfoCard style={{ marginTop: 20 }}><H3>Before opening</H3><Copy>The locked set has not been used to update the beliefs or make your guess. Committing opens it once and reveals the hidden rates and simulated outcomes.</Copy></InfoCard>
          <Actions><span /><Primary type="button" disabled={!choice || revealed} onClick={() => void openLockedSet()}>{revealed ? 'Test set already opened' : 'Commit choice and open the locked test set'}</Primary></Actions>
        </>}

        {step === 6 && trial && revealed && choice && guessTreatment && <>
          <Title>The locked test set is open</Title>
          <Copy><strong>Simulated trial #{trial.seed}.</strong> The locked outcomes appeared only after you committed the treatment.</Copy>
          <Grid>
            <InfoCard><Eyebrow>Hidden true rate · simulated</Eyebrow><BigNumber>{percent(trial.trueRateA)}</BigNumber><Copy>Treatment A</Copy></InfoCard>
            <InfoCard><Eyebrow>Hidden true rate · simulated</Eyebrow><BigNumber>{percent(trial.trueRateB)}</BigNumber><Copy>Treatment B</Copy></InfoCard>
          </Grid>
          <InfoCard style={{ marginTop: 18 }}><H3>Was your final guess right?</H3><Copy>{trial.trueRateA === trial.trueRateB ? 'The hidden rates were tied, so there is no correct treatment to score.' : guessCorrect ? `Yes. ${treatmentName(guessTreatment)} had the higher hidden recovery rate.` : `No. ${treatmentName(guessTreatment)} did not have the higher hidden recovery rate.`}</Copy></InfoCard>
          <H2>Simulated outcomes in the locked test set</H2>
          <Copy>Your action, {treatmentName(choice)}, had {selectedCount} recoveries; the other treatment had {otherCount}. Both are simulated possible outcomes for the same locked patients.</Copy>
          <div role="img" aria-label={`Locked test set, simulated: treatment ${choice} had ${selectedCount} recoveries and treatment ${choice === 'A' ? 'B' : 'A'} had ${otherCount}`}>
            <ChartBox><ResponsiveContainer width="100%" height="100%"><BarChart data={[{ treatment: `Your choice ${choice}`, recovered: selectedCount }, { treatment: `Other treatment ${choice === 'A' ? 'B' : 'A'}`, recovered: otherCount }]} margin={{ top: 22, right: 20, bottom: 42, left: 20 }}>
              <CartesianGrid stroke="#dce5ec" strokeDasharray="4 4" /><XAxis dataKey="treatment" tick={{ fontSize: 16 }}><Label value="Treatment" position="insideBottom" offset={-28} fontSize={16} /></XAxis><YAxis domain={[0, trial.parameters.lockedPatients]} tick={{ fontSize: 16 }}><Label value="Recovered out of locked patients" angle={-90} position="insideLeft" fontSize={16} /></YAxis><Tooltip contentStyle={{ fontSize: 16 }} itemStyle={{ fontSize: 16 }} labelStyle={{ fontSize: 16 }} /><Bar dataKey="recovered" name="Recoveries (simulated)" fill="#0877b9" label={{ position: 'top', fontSize: 16 }} />
            </BarChart></ResponsiveContainer></ChartBox>
          </div>
          <H2>Predicting the locked patients</H2>
          <Copy>Each prediction uses the online outcomes from the treatment you chose. Score is the log₁₀ likelihood of the locked outcomes; higher is better. Per patient divides by {trial.parameters.lockedPatients}, so rounds of different sizes can be compared.</Copy>
          <Grid>
            <InfoCard><H3>Bayes score</H3><BigNumber style={{ fontSize: 38 }}>{displayScore(bayesScore)}</BigNumber><Copy>{displayScore(bayesScore / trial.parameters.lockedPatients)} per patient · predicted chance {percent(testChanceBayes)}</Copy></InfoCard>
            <InfoCard><H3>Maximum-likelihood score</H3><BigNumber style={{ fontSize: 38 }}>{displayScore(mlScore)}</BigNumber><Copy>{displayScore(mlScore / trial.parameters.lockedPatients)} per patient · predicted chance {percent(testChanceMl)}</Copy>{!Number.isFinite(mlScore) && <Copy><strong>−∞:</strong> the model said this could not happen, and it did. That is overconfident.</Copy>}</InfoCard>
          </Grid>
          {trial.trueRateA !== trial.trueRateB && <>
            <H2>Scoring the final guess</H2>
            <Copy>For the yes-or-no fact “was your chosen treatment truly better?”, the score is log₁₀ of the stated confidence if correct and log₁₀ of one minus that confidence if incorrect. Higher is better.</Copy>
            <Grid><InfoCard><H3>Bayes confidence score</H3><Copy>{displayScore(confidenceScore(bayesConfidence, guessCorrect))}</Copy></InfoCard><InfoCard><H3>Your guess score</H3><Copy>{displayScore(confidenceScore(guess, guessCorrect))}</Copy></InfoCard></Grid>
          </>}
        </>}

        {step === 7 && trial && revealed && guessTreatment && <>
          <Title>What it means</Title>
          <Lead>This round is one example of learning while making choices under uncertainty. It is not a guarantee about future patients.</Lead>
          <List>
            <li>Thompson sampling sometimes tries a treatment because its belief allows a high recovery chance, even if its average is lower. A purely greedy rule would always choose the higher current average.</li>
            <li>Online choices affect which treatment gets more patients, so the data can be uneven.</li>
            <li>A probability answer describes uncertainty under a model’s story. A simulated test result is only one possible outcome.</li>
          </List>
          <InfoCard><H3>Your guess and Bayes</H3><Copy>You chose {treatmentName(guessTreatment)} at {percent(guess)} confidence. Bayes assigned {percent(bayesConfidence)} probability to that treatment having the higher recovery rate.</Copy><Copy>Thompson sampling suggested a treatment for each patient. You followed {onlineDecisions.length - overrides} recommendations and chose the other treatment {overrides} times. Final assignments: {countA} on A and {countB} on B (simulated).</Copy></InfoCard>
          <H2>Planning example</H2>
          <Copy>{planningExample.label}: if A has {planningExample.recoveriesA} recoveries out of {planningExample.patientsA}, and B has {planningExample.recoveriesB} out of {planningExample.patientsB}, Bayes with a flat prior gives about {percent(exampleBayes)} chance that A’s rate is higher. This is made-up, not observed data.</Copy>
          <H2>This session</H2>
          {history.length === 0 ? <Copy>No completed rounds yet.</Copy> : history.map((item, index) => <HistoryRow key={`${item.seed}-${index}`}><span>Simulated trial #{item.seed}</span><span>Thompson · guessed {item.guessTreatment} at {percent(item.guess)}</span><span>{item.correct === null ? 'Hidden rates tied' : item.correct ? 'Guess correct' : 'Guess incorrect'}</span></HistoryRow>)}
          <InfoCard style={{ marginTop: 18 }}><H3>About this activity</H3><Copy>Outcomes are simulated in this app. Session history clears when the page reloads. This activity is educational, not medical advice. Keep learning about probability and decision-making under uncertainty.</Copy><Copy>Data: simulated patient outcomes generated in this app for each trial; no external dataset.</Copy></InfoCard>
          <InfoCard style={{ marginTop: 18 }}><H3>AI-use note for your submission</H3><Copy>AI helped implement the interface, simulation and probability calculations from the student’s SPECS.md. The student chose the project question, model, zero-case cold start, per-patient Thompson recommendations with a choice to follow or override, final guess timing, locked test set, and educational purpose. Review this description and edit it if your account needs more detail.</Copy></InfoCard>
        </>}

        <Actions>
          <Secondary type="button" onClick={back} disabled={step === 0}>Back</Secondary>
          {step === 1 && trial ? <ActionGroup>
            <Secondary type="button" onClick={() => void startNewTrial()}>Start new trial with these parameters</Secondary>
            <Primary type="button" onClick={next}>Continue current trial</Primary>
          </ActionGroup> : step !== 5 && step !== 7 && <Primary type="button" onClick={next} disabled={(step === 2 && !onlineComplete) || (step === 3 && (!guessTreatment || !guessLocked)) || (step === 6 && !revealed) || step === 7}>{step === 0 ? 'Start' : step === 1 ? 'Start simulated trial' : step === 2 ? onlineComplete ? 'Make your final guess' : `Assign all ${trial?.parameters.onlinePatients ?? 20} patients to continue` : step === 3 ? 'Lock your final guess to continue' : step === 6 ? 'Continue' : 'Next'}</Primary>}
          {step === 7 && <Primary type="button" onClick={() => void startNewTrial()}>Start new simulated trial</Primary>}
        </Actions>
        <Copy><strong>{step === 0 ? 'What to expect:' : 'What just happened:'}</strong> {step === 0 ? 'You’ll start with equal uncertainty. Thompson sampling will recommend treatments, and you can decide whether to follow each suggestion.' : step === 1 ? 'These parameters define the next simulated round.' : step === 2 ? onlineComplete ? 'The online assignments are complete; your final guess comes before the Bayesian answer.' : recommendation ? 'Thompson sampling made a recommendation; your choice determines which outcome is observed.' : 'Thompson sampling recommends a treatment, and you decide whether to follow it.' : step === 3 ? guessLocked ? 'Your final treatment guess and confidence are locked.' : 'You are recording your judgment after the online decisions.' : step === 4 ? 'The Bayesian probability describes uncertainty under the model.' : step === 5 ? 'Your treatment for the locked group is waiting for you to commit.' : step === 6 ? 'The locked outcomes have been opened and scored once.' : 'You compared Thompson sampling, your choices, the model, and one simulated test result.'}</Copy>
      </Panel>
    </Page>
  </>;
}
