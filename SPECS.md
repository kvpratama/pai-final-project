# Spec: How Sure Should We Be?

## Purpose and question

The app is a step-by-step lesson in decision-making under uncertainty. The player first sees a random initial sample of 10 patients on each treatment, then advances 20 Thompson-sampling assignments one at a time, and finally asks: **after these observations, how sure should we be about which treatment is better?**

- **"How sure"** means the probability, under the model, that A has a higher recovery rate than B (or the reverse, if the player guesses B).
- **Initial sample:** 10 simulated outcomes on A and 10 on B, generated independently before the online phase. These outcomes update the flat prior into the first Beta beliefs.
- **Online decision** means assigning each next patient using outcomes seen so far. Thompson sampling draws a possible rate from each treatment's current Beta belief, then assigns the patient to the treatment with the larger draw.
- **Audience:** the author and anyone who views the final project. It assumes only what the PAI course covered.
- **Data:** every patient is simulated in the browser, fresh each round, and labelled "simulated". Thompson sampling is the fixed online policy; the player advances 20 assignments one at a time.
- **Not medical advice.** The app says so on its first screen.

## Decisions so far

The big decisions are yours; Claude offered options for each. The online lesson format and policy rules below were approved by you.

| Decision | Choice | Made by |
| --- | --- | --- |
| Direction | Decision-making under uncertainty for new treatments with little data | You |
| Data | Simulated, generated fresh every round | You |
| Game design | Show a random initial sample of 10 per treatment; then step through 20 Thompson-sampling assignments; make a final guess; choose treatment for the locked test set | You clarified and approved this design |
| Question | After the initial sample and online decisions, how sure should we be about which treatment is better? | You, adapted from the original question |
| Meaning of "how sure" | Probability that the player's chosen treatment truly has the higher recovery rate | Updated from the player's final A/B guess |
| Final guess | After the online patients, choose A or B and confidence from 50% to 100%, before seeing the final probability answer | You approved this timing |
| Model | Both: Bayes with a flat prior answers "how sure"; maximum likelihood is the baseline | You (first chose maximum likelihood only, then switched after Claude flagged that it gives no "how sure") |
| Locked test set | The remaining patients, opened once after the player commits | You |
| True recovery rates | Secret each round, drawn at random within a parameter-set range, revealed when the locked test set opens | You |
| What the results mean | Teach the basic ideas behind decisions under uncertainty, help the player understand this round's results in that context, and encourage further learning in this area. | You |
| Online policy | Thompson sampling only; there is no policy chooser | You |
| Online decisions | 20 total patient assignments per trial | You approved this default |
| Initial sample | 10 simulated patients on A and 10 on B before online decisions | You clarified this must remain |

## The probability model

The models share one story and two parameters. Greedy and Thompson sampling are policies for choosing which treatment to try next; they do not change the probability model.

**Story:** each patient on treatment A recovers with the same hidden chance p\_A, independently of every other patient. Patients on B recover with chance p\_B. **Parameters:** p\_A and p\_B.

For one treatment with s recoveries out of k patients, the likelihood of a value p is:

```latex
L(p) = p^{s}\,(1-p)^{k-s}
```

**Maximum likelihood (baseline).** Pick the p that makes the data most likely. With observations, p̂ = s/k. It gives one best guess and no "how sure"; the app shows each estimate and says it cannot state how sure it is. With no observations, every p is equally likely under the data, so the score uses a neutral prediction of 0.5.

```latex
\hat{p} = \frac{s}{k}
```

**Bayes with a flat prior (answers the question).** Before any patients, every p from 0 to 1 is equally believable. After the data, belief in each p is proportional to its likelihood (a Beta(s+1, k−s+1) belief). Explain Beta in plain words as a curve that describes which recovery rates are more or less plausible after the outcomes so far. The final answer is P(p\_A > p\_B); the chance B is better is its complement:

```latex
P(p_A > p_B \mid \text{data}) = \int_0^1 \int_0^{p_A} \text{belief}_A(p_A)\,\text{belief}_B(p_B)\; dp_B\, dp_A
```

**How the final probability is computed.** The answer uses a deterministic numerical approximation, so it gives the same result every time for the same outcomes. This final calculation does not sample parameter values:

1. Split 0 to 1 into 1,001 grid points (0, 0.001, …, 1).
2. At each point, compute s·ln p + (k−s)·ln(1−p), treating 0·ln 0 as 0. Exponentiate and normalise to get each treatment's belief weights.
3. P(p\_A > p\_B) = Σ over points j of weight\_A(j) × (B's weight below j), plus half of the weight where both sit on the same point.

**Chance the next patient recovers** (used for the score): Bayes predicts (s+1)/(k+2); maximum likelihood predicts s/k.

**Empirical recovery rate:** compare s/k separately for each treatment; online assignments may leave different sample sizes. If a treatment has no observations, its empirical rate is not defined. The final guess is an explicit A or B choice, rather than an automatic leader from raw recovery counts.

**Initial sample.** Generate 10 outcomes for A and 10 for B. These are not the prior: before them, each treatment has the flat Beta(1,1) prior. After the initial outcomes, its belief is Beta(s + 1, k − s + 1).

**Thompson sampling policy.** For each of the next 20 patients, draw one possible recovery rate from each treatment's current Beta belief. Assign the next patient to the treatment with the higher draw, then reveal its simulated outcome and update that treatment's belief. Explain this in plain words: a treatment with a wide belief sometimes gets a high draw and a chance to be tried, even when its average is not currently highest. The app uses the same 1,001-point belief grid to draw these values and shows both sampled values for each decision. Thompson sampling is fixed; there is no policy chooser.

Thompson sampling makes seeded random draws from the grid weights only to choose an arm. The final probability P(p\_A > p\_B) is computed deterministically from the grid weights and does not use those policy draws.

## Simulated data

Each round is a fresh simulated trial: secret true rates, a random initial sample of 10 patients on each treatment, 20 sequential online assignments, and a locked group of remaining patients.

When the player presses **Start new simulated trial**:

1. Pick a new seed with Math.random and show it ("Simulated trial #48213"). Everything after this uses a seeded generator (mulberry32), so a seed replays the same round.
2. Draw the secret true rates p\_A and p\_B independently and uniformly between the range parameter's low and high. Hide them.
3. Generate 10 initial patients per treatment. Reveal all 20 initial outcomes and update each flat prior to its first Beta belief.
4. For each of the 20 online patients, Thompson sampling draws one possible rate from each current belief and assigns the patient to the treatment with the higher draw. The player advances one patient at a time; reveal only that patient's simulated outcome, then update that treatment's counts and Beta belief.
5. After 20 online assignments, the player chooses which treatment they think has the higher true recovery rate and locks a confidence guess from 50% to 100%. This happens before the app reveals the final P(p\_A > p\_B) answer.
6. After the player commits a treatment for the locked group, reveal each of the R locked patients' outcomes under **both** treatments. Only a simulation can do this; it lets the reveal show what the other treatment would have done.

Parameters change the next round only, so a round in progress never shifts under the player.

| parameter | Default | Range | Why it matters |
| --- | --- | --- | --- |
| Initial patients per treatment | 10 | Fixed | Gives both treatments an equal random starting sample |
| Thompson-sampled online patients (n) | 20 | 1 to 50 | More decisions provide more evidence; Thompson sampling chooses which treatment gets each patient |
| Patients in the locked test set (R) | 100 | 10 to 500 | How many people live with the decision |
| Range for the secret true rates | 0 to 1 | low 0 to 0.9, high 0.1 to 1, low below high | At 0 to 1 the world matches the flat prior; narrowing it shows what happens when it doesn't |

The online-patient default of 20 was approved by the student; the other defaults began as Claude's proposals and remain adjustable. Call these controls “parameters” or “settings” in the app, never “knobs.”

## The lesson, step by step

The app walks the player through nine steps. Every step ends with a one-line "What just happened" in plain English.

1. **The question.** Shows the question, the model story in one sentence, and "Everything here is simulated. This is a learning tool, not medical advice." Button: Start.
2. **Set up the world.** Set n online patients, R locked patients, and the range of hidden true rates. Starting a trial hides the true rates.
3. **Initial sample.** Reveal 10 randomly generated outcomes each for A and B. Explain that these update the flat prior into the initial Beta beliefs.
4. **Online decisions.** Explain Thompson sampling and the Beta beliefs. The player activates "Assign next patient"; Thompson sampling draws from each treatment's belief, selects A or B automatically, and reveals one simulated outcome. The two Beta curves update. Show the two sampled values, arm counts and recoveries. No policy choice is offered. Back may review earlier screens, but cannot repeat an assignment or reveal an outcome twice.
5. **Your final guess.** After all n online assignments, ask the player to choose A or B for which has the higher true recovery rate and give confidence from 50% to 100%. Lock both before showing the final probability answer. Explain that this guess comes after acting under uncertainty.
6. **How sure?** Show P(p\_A > p\_B) and its complement, the player's selected treatment and confidence, and maximum likelihood's rate estimate for each arm. Use all 10 initial outcomes per treatment plus the online outcomes. Show final belief curves with labelled posterior means. Compare this round's guess with the Bayesian answer.
7. **Decide for the locked group.** The player chooses A or B for all R remaining patients. A confirm dialog says that committing opens the locked test set once.
8. **Open the locked test set.** Reveal the true p\_A and p\_B, whether the final guess was correct, and simulated outcomes under the chosen treatment versus the other. Show the scores below.
9. **What it means.** Explain that a probability answer depends on a model's story, online decisions affect which data arrive, small samples leave uncertainty, and simulated test outcomes are only possible outcomes. Show session history and the made-up A 7 of 10 / B 5 of 10 example. Encourage further learning. End with Try again and an AI-use note. Remind players that the activity is educational, not medical advice.

**On every screen:** a Start new simulated trial button (with confirmation if a round is in progress), a step indicator, and Back and Next controls where the step permits. After the locked test set opens, the policy, online outcomes, final guess and committed treatment are frozen for that trial.

The step 9 takeaway above follows the student's chosen educational purpose for the project.

## Locked test set and score

The locked test set is the R remaining patients of the round. It stays hidden until the player commits a treatment at step 7, opens once, and cannot be re-locked; a new trial brings a new locked set.

**Score 1: predicting the locked patients.** Each model predicts a chance q that a patient on the chosen treatment recovers, using the initial sample plus online outcomes from that treatment. The score is the log10 likelihood of what the locked patients actually did. Higher is better. The app also shows score ÷ R, so rounds with different R compare fairly. If no online patient was assigned to a treatment, its 10 initial outcomes still provide data for the prediction.

```latex
\text{score} = \sum_{\text{recovered}} \log_{10} q \;+\; \sum_{\text{not recovered}} \log_{10}(1-q)
```

**The −∞ case.** If all (or none) of the online patients and initial sample for the chosen treatment recovered, maximum likelihood predicts q = 1 (or 0). One locked patient who does otherwise makes its score −∞. The app shows "−∞: the model said this could not happen, and it did. That is overconfident." Bayes never predicts exactly 0 or 1, so its score stays finite.

**Score 2: scoring the final guess.** The yes-or-no fact is whether the player's chosen treatment truly has the higher hidden rate. A confidence c scores log10(c) if correct and log10(1 − c) if incorrect. For a guess of A, Bayesian confidence is P(p\_A > p\_B); for B it is the complement. The app scores both the player's guess and this Bayesian confidence.

**Calibration (optional extension).** Calibration is not required for the core lesson. If included, use the course's average gap as the calibration number and explain calibrated, overconfident and underconfident in plain words; do not add another calibration number.

## Charts, controls and look

Every chart and drawing has a visible title and labelled axes, and every data panel carries a "Simulated" badge.

| Chart | Step | Library | x-axis | y-axis | Extra labels |
| --- | --- | --- | --- | --- | --- |
| Initial sample | 3 | react-icons/fa (FaUserCheck, FaUserTimes) | — | — | A and B each show 10 simulated outcomes with text labels |
| Beta beliefs during online decisions | 4 | recharts LineChart | Recovery chance p (0 to 1) | Belief density | Thompson sampled p values and labelled treatment lines |
| Final Beta beliefs | 6 | recharts LineChart | Recovery chance p (0 to 1) | Belief density | Posterior means and accessible text summary |
| Online assignments | 4 | Text and patient outcome card | Patient number | — | Thompson sampled values, assigned treatment, simulated outcome, arm counts |
| Locked test results | 8 | recharts BarChart | Your choice vs the other treatment | Recovered out of R (simulated) | Value printed on each bar |
| Calibration (optional extension) | 9 | recharts BarChart | As appropriate to the average-gap explanation | As appropriate to the average-gap explanation | Explain the course's average gap; omit this chart from the core lesson unless its design is specified |

**Controls.** Parameters are native range inputs with a label, a visible value and aria-valuetext, so arrow keys work. Every action is a real button with a visible 3px focus outline. Confirm dialogs use sweetalert2, which supports Enter, Escape and focus trapping. All text must be at least 16px, every control must have a label and work by keyboard, and contrast must be at least 3:1. Give every chart, patient grid and other drawing a visible title and an accessible text alternative.

**Look.** Body text 18px; nothing below 16px, including chart ticks and legends. A and B differ by colour and by letter label, and B's lines are dashed, so colour is never the only cue. Styling is styled-components, one centred column that works on a phone.

**Formulas.** The checker allows imports from `katex`, but does not allow package subpath imports such as `katex/dist/katex.min.css`. Prefer plain-text formulas. Only use KaTeX if its CSS can be included without a disallowed import and the local checker passes. Never use dangerouslySetInnerHTML.

## Files and technical rules

Four files, each with a different name, uploaded together in the website part of the Final Project submit form.

| File | Holds |
| --- | --- |
| App.tsx | The React app, nine lesson screens, online flow, charts and controls |
| probability.ts | Seeded simulation, initial outcomes, Beta grid, Thompson sampling and scores |
| parameterDefaults.json | Default, min, max and step for each parameter; grid size (1,001) |
| planningExample.json | The made-up example (A 7 of 10, B 5 of 10) and author's example guess (0.60), labelled "made-up example, not data" |

Keep all site files inside `app/`; only that folder is uploaded. Every uploaded file must have a different name because the upload may flatten folders.

**Rules the app must pass:**

- Imports only from react, recharts, styled-components, react-icons/fa, sweetalert2, katex, and relative paths inside app/. Do not import `katex/dist/katex.min.css` unless the checker explicitly permits it.
- No network: no fetch, XMLHttpRequest or WebSocket, and no outside links for images, scripts or fonts. Use the system font stack.
- None of: eval, new Function, localStorage, cookies, window.open, dangerouslySetInnerHTML, or script, iframe, object or embed tags. Session history lives in React state only, and the app says it clears on reload.
- Under 1 MB of code in total.
- Text at least 16px, a text label on every chart and drawing, every control usable by keyboard.

## Checks before submitting

Tick these off once the app is built.

- [ ] The grid's P(p\_A > p\_B) for the made-up example matches an independent 100,000-draw check to within 1 percentage point.
- [ ] Each trial starts with exactly 10 simulated outcomes on A and 10 on B, which update the flat prior.
- [ ] There is no policy chooser; Thompson sampling is used for all 20 online decisions.
- [ ] Each online decision reveals one simulated outcome and updates only that arm's Beta belief; replaying the same seed and parameters reproduces the round.
- [ ] The final A/B guess and confidence lock after the initial sample and 20 online patients, before the final probability answer.
- [ ] Maximum likelihood with 2 of 2 recovered predicts 1.0, and one locked failure makes its score −∞ with the overconfident message.
- [ ] The locked test set cannot be opened twice, Back cannot reveal it early, and a new trial creates a new one.
- [ ] The same seed replays the same round.
- [ ] Every number that comes from data says "simulated".
- [ ] A keyboard-only run through all nine steps works, with focus always visible.
- [ ] Every chart and drawing has a title, labelled axes where applicable, and an accessible text alternative; no text under 16px; contrast is at least 3:1.
- [ ] A search of the code finds none of the banned words or tags, and only allowed imports.
- [ ] Total size is under 1 MB.
- [ ] The AI-use log is copied out of the app for the submit form.
