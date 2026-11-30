# Spec: How Sure Should We Be?

## Purpose and question

The app is a step-by-step lesson in decision-making under uncertainty. The player starts with no patient outcomes and a flat prior, then advances 20 Thompson-sampling assignments one at a time, and finally asks: **after these observations, how sure should we be about which treatment is better?**

- **"How sure"** means the probability, under the model, that A has a higher recovery rate than B (or the reverse, if the player guesses B).
- **Starting point:** no initial cases. Both treatments begin with the flat Beta(1,1) prior; the first online assignment is made under this uncertainty.
- **Online decision** means choosing an assignment using outcomes seen so far. Thompson sampling draws a possible rate from each treatment's current Beta belief and recommends the treatment with the larger draw; the player may follow or override that recommendation.
- **Audience:** the author and anyone who views the final project. It assumes only what the PAI course covered.
- **Data:** every patient is simulated in the browser, fresh each round, and labelled "simulated". Thompson sampling makes a recommendation for each of 20 patients; the player decides whether to follow it.
- **Not medical advice.** The app says so on its first screen.

## Decisions so far

The big decisions are yours; Claude offered options for each. The online lesson format and policy rules below were approved by you.

| Decision | Choice | Made by |
| --- | --- | --- |
| Direction | Decision-making under uncertainty for new treatments with little data | You |
| Data | Simulated, generated fresh every round | You |
| Game design | Start from zero cases; review and accept or override 20 Thompson recommendations; make a final guess; choose treatment for the locked test set | You selected the zero-case start and user choice after each recommendation |
| Question | After online decisions, how sure should we be about which treatment is better? | You, adapted from the original question |
| Meaning of "how sure" | Probability that the player's chosen treatment truly has the higher recovery rate | Updated from the player's final A/B guess |
| Final guess | After the online patients, choose A or B and confidence from 50% to 100%, before seeing the final probability answer | You approved this timing |
| Model | Both: Bayes with a flat prior answers "how sure"; maximum likelihood is the baseline | You (first chose maximum likelihood only, then switched after Claude flagged that it gives no "how sure") |
| Locked test set | The remaining patients, opened once after the player commits | You |
| True recovery rates | Secret each round, drawn at random within a parameter-set range, revealed when the locked test set opens | You |
| What the results mean | Teach the basic ideas behind decisions under uncertainty, help the player understand this round's results in that context, and encourage further learning in this area. | You |
| Online recommendations | Thompson sampling recommends one treatment for each patient; the player can follow or override each suggestion | You |
| Online decisions | 20 total patient assignments per trial | You approved this default |
| Starting evidence | Zero patient cases; flat Beta(1,1) priors start the online decisions | You chose this |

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

**Starting beliefs.** Begin with no outcomes. Each treatment has the flat Beta(1,1) prior, meaning every recovery chance from 0 to 1 is equally plausible. After s recoveries from k assigned patients, its belief is Beta(s + 1, k − s + 1).

**Thompson sampling recommendations.** For each of the 20 patients, draw one possible recovery rate from each treatment's current Beta belief and recommend the treatment with the higher draw. Show the player both sampled values and the recommendation before revealing an outcome. The player can follow the recommendation or choose the other treatment. Reveal only the outcome for the treatment the player assigned, then update that treatment's belief. The first recommendation uses the two flat priors. Explain in plain words: a treatment with a wide belief sometimes gets a high draw and a chance to be tried, even when its average is not currently highest. The app uses the same 1,001-point belief grid to draw these values. The recommendation is always Thompson sampling; if the player overrides it, the overall assignment process is user-guided.

Thompson sampling makes seeded random draws from the grid weights only to choose an arm. The final probability P(p\_A > p\_B) is computed deterministically from the grid weights and does not use those policy draws.

## Simulated data

Each round is a fresh simulated trial: secret true rates, 20 sequential online assignments beginning from zero cases, and a locked group of remaining patients.

When the player presses **Start new simulated trial**:

1. Pick a new seed with Math.random and show it ("Simulated trial #48213"). Everything after this uses a seeded generator (mulberry32), so a seed replays the same round.
2. Draw the secret true rates p\_A and p\_B independently and uniformly between the range parameter's low and high. Hide them.
3. Begin with zero patient outcomes and the flat Beta(1,1) prior on both treatments.
4. For each of the 20 online patients, Thompson sampling draws one possible rate from each current belief and recommends the treatment with the higher draw. The player chooses to follow the recommendation or assign the other treatment. Reveal only the chosen treatment's simulated outcome, then update that treatment's counts and Beta belief.
5. After 20 online assignments, the player chooses which treatment they think has the higher true recovery rate and locks a confidence guess from 50% to 100%. This happens before the app reveals the final P(p\_A > p\_B) answer.
6. After the player commits a treatment for the locked group, reveal each of the R locked patients' outcomes under **both** treatments. Only a simulation can do this; it lets the reveal show what the other treatment would have done.

Parameters change the next round only, so a round in progress never shifts under the player.

| parameter | Default | Range | Why it matters |
| --- | --- | --- | --- |
| Online patients (n) | 20 | 1 to 50 | More decisions provide more evidence; Thompson sampling recommends an assignment and the player decides whether to follow |
| Patients in the locked test set (R) | 100 | 10 to 500 | How many people live with the decision |
| Range for the secret true rates | 0 to 1 | low 0 to 0.9, high 0.1 to 1, low below high | At 0 to 1 the world matches the flat prior; narrowing it shows what happens when it doesn't |

The online-patient default of 20 was approved by the student; the other defaults began as Claude's proposals and remain adjustable. Call these controls “parameters” or “settings” in the app, never “knobs.”

## The lesson, step by step

The app walks the player through eight steps. The first screen ends with a one-line "What to expect" preview; later steps end with a one-line "What just happened" recap in plain English.

1. **The question.** Shows the question and model story in one sentence, and says "Everything here is simulated. This is a learning tool, not medical advice." Button: Start.
2. **Set up the world.** Set n online patients, R locked patients, and the range of hidden true rates. Starting a trial hides the true rates. When returning to setup during a trial, adjacent bottom actions let the player either "Continue current trial" or "Start new trial with these parameters," applying changed settings to a fresh trial.
3. **Online decisions.** Explain Thompson sampling and the flat Beta beliefs. The player asks for a recommendation; the app shows both sampled rates and which treatment Thompson sampling recommends. The player chooses using two consistently named buttons, "Treatment A" and "Treatment B," placed above the Patients so far list and colored to match their chart lines. Treatment A uses teal; Treatment B uses orange. Only then does one simulated outcome appear and update the chosen treatment's belief. Show the belief chart, then each treatment's current Beta(a,b) values, where a = recoveries + 1 and b = non-recoveries + 1, immediately above the recommendation and choice controls. Also show sampled values, recommended and assigned treatments, arm counts, and recoveries. Back may review earlier screens, but cannot repeat an assignment or reveal an outcome twice.
4. **Your final guess.** After all n online assignments, ask the player to choose A or B for which has the higher true recovery rate and give confidence from 50% to 100%. Lock both before showing the final probability answer. Explain that this guess comes after acting under uncertainty.
5. **How sure?** Show P(p\_A > p\_B) and its complement, the player's selected treatment and confidence, and maximum likelihood's rate estimate for each arm. Use all online outcomes and the flat prior. Show final belief curves with labelled posterior means. Explain that the 1,001 normalized grid weights are combined by summing A's weight times the cumulative B weight below each A rate, splitting ties equally; P(p\_B > p\_A) is the complement. Compare this round's guess with the Bayesian answer.
6. **Decide for the locked group.** The player chooses A or B for all R remaining patients. A confirm dialog says that committing opens the locked test set once.
7. **Open the locked test set.** Reveal the true p\_A and p\_B, whether the final guess was correct, and simulated outcomes under the chosen treatment versus the other. Show the scores below.
8. **What it means.** Explain that a probability answer depends on a model's story, online decisions affect which data arrive, small samples leave uncertainty, and simulated test outcomes are only possible outcomes. Show session history and the made-up A 7 of 10 / B 5 of 10 example. Encourage further learning. End with Try again and an AI-use note. Remind players that the activity is educational, not medical advice.

**Navigation:** every screen shows "Decision-making under uncertainty (DMU)" in the top-right header. The opening screen leads into setup; setup starts the first trial. Results offers a clear way to start another simulated trial. During an active trial, restarting is available from setup beside the parameters, where the player can either continue the current trial or start a new one with the selected parameters. A confirmation protects an unfinished trial. Every screen has a step indicator and Back and Next controls where the step permits. After the locked test set opens, the recommendations, online outcomes, final guess and committed treatment are frozen for that trial.

The step 8 takeaway above follows the student's chosen educational purpose for the project.

## Locked test set and score

The locked test set is the R remaining patients of the round. It stays hidden until the player commits a treatment at step 6, opens once, and cannot be re-locked; a new trial brings a new locked set.

**Score 1: predicting the locked patients.** Each model predicts a chance q that a patient on the chosen treatment recovers, using online outcomes from that treatment and the flat prior. The score is the log10 likelihood of what the locked patients actually did. Higher is better. The app also shows score ÷ R, so rounds with different R compare fairly. If no online patient was assigned to a treatment, maximum likelihood uses a neutral prediction of 0.5 and Bayes uses its flat prior.

```latex
\text{score} = \sum_{\text{recovered}} \log_{10} q \;+\; \sum_{\text{not recovered}} \log_{10}(1-q)
```

**The −∞ case.** If all (or none) of the observed online patients for the chosen treatment recovered, maximum likelihood predicts q = 1 (or 0). One locked patient who does otherwise makes its score −∞. The app shows "−∞: the model said this could not happen, and it did. That is overconfident." Bayes never predicts exactly 0 or 1, so its score stays finite.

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
| App.tsx | The React app, eight lesson screens, online flow, charts and controls |
| probability.ts | Seeded simulation, online outcomes, Beta grid, Thompson sampling recommendations and scores |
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
- [ ] Each trial starts with zero cases and flat Beta(1,1) priors on both treatments.
- [ ] Each of the 20 patients gets a Thompson-sampling recommendation; the player can follow it or choose the other treatment before seeing that patient's outcome.
- [ ] Each online decision reveals one simulated outcome and updates only that arm's Beta belief; replaying the same seed and parameters reproduces the round.
- [ ] The final A/B guess and confidence lock after 20 online patients, before the final probability answer.
- [ ] Maximum likelihood with 2 of 2 recovered predicts 1.0, and one locked failure makes its score −∞ with the overconfident message.
- [ ] The locked test set cannot be opened twice, Back cannot reveal it early, and a new trial creates a new one.
- [ ] The same seed replays the same round.
- [ ] Every number that comes from data says "simulated".
- [ ] A keyboard-only run through all eight steps works, with focus always visible.
- [ ] Every chart and drawing has a title, labelled axes where applicable, and an accessible text alternative; no text under 16px; contrast is at least 3:1.
- [ ] A search of the code finds none of the banned words or tags, and only allowed imports.
- [ ] Total size is under 1 MB.
- [ ] The AI-use log is copied out of the app for the submit form.
