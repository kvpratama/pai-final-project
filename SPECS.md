# Spec: How Sure Should We Be?

## Purpose and question

The app is a step-by-step lesson in the basics of decision-making under uncertainty, built around one question: **after n patients, how sure should we be about which treatment is better?**

- **"How sure"** means one number: the probability that the treatment that looks better in the first n patients really is better.
- **Audience:** the author and anyone who views the final project. It assumes only what the PAI course covered.
- **Data:** every patient is simulated in the browser, fresh each round, and labelled "simulated". The player can start a new simulated trial at any time.
- **Not medical advice.** The app says so on its first screen.

## Decisions so far

The big decisions are yours; Claude offered options for each. One is still open: what the results mean, which comes after the app runs.

| Decision | Choice | Made by |
| --- | --- | --- |
| Direction | Decision-making under uncertainty for new treatments with little data | You |
| Data | Simulated, generated fresh every round | You |
| Game design | Show the first n patients; the player picks one treatment for everyone else; adjustable parameters; start new any time | You |
| Question | After n patients, how sure should we be about which treatment is better? | You, from three phrasings Claude offered |
| Meaning of "how sure" | Probability that the treatment that looks better really is better | Claude proposed; you kept it |
| Guess before looking | About 60%, for a made-up example: A 7 of 10 recovered, B 5 of 10 | You |
| Model | Both: Bayes with a flat prior answers "how sure"; maximum likelihood is the baseline | You (first chose maximum likelihood only, then switched after Claude flagged that it gives no "how sure") |
| Locked test set | The remaining patients, opened once after the player commits | You |
| True recovery rates | Secret each round, drawn at random within a parameter-set range, revealed when the locked test set opens | You |
| What the results mean | Teach the basic ideas behind decisions under uncertainty, help the player understand this round's results in that context, and encourage further learning in this area. | You |

## The probability model

Both models share one story and two parameters; they differ only in what they do with the likelihood.

**Story:** each patient on treatment A recovers with the same hidden chance p\_A, independently of every other patient. Patients on B recover with chance p\_B. **Parameters:** p\_A and p\_B.

For one treatment with s recoveries out of k patients, the likelihood of a value p is:

```latex
L(p) = p^{s}\,(1-p)^{k-s}
```

**Maximum likelihood (baseline).** Pick the p that makes the data most likely. It gives one best guess and no "how sure"; the app shows its pick and says it cannot state how sure it is.

```latex
\hat{p} = \frac{s}{k}
```

**Bayes with a flat prior (answers the question).** Before any patients, every p from 0 to 1 is equally believable. After the data, belief in each p is proportional to its likelihood (a Beta(s+1, k−s+1) belief). "How sure" is the chance that the leader's p is the larger one:

```latex
P(p_A > p_B \mid \text{data}) = \int_0^1 \int_0^{p_A} \text{belief}_A(p_A)\,\text{belief}_B(p_B)\; dp_B\, dp_A
```

**How the app computes it.** The app uses a deterministic numerical approximation, so it gives the same result every time. It does not sample parameter values:

1. Split 0 to 1 into 1,001 grid points (0, 0.001, …, 1).
2. At each point, compute s·ln p + (k−s)·ln(1−p), treating 0·ln 0 as 0. Exponentiate and normalise to get each treatment's belief weights.
3. P(p\_A > p\_B) = Σ over points j of weight\_A(j) × (B's weight below j), plus half of the weight where both sit on the same point.

**Chance the next patient recovers** (used for the score): Bayes predicts (s+1)/(k+2); maximum likelihood predicts s/k.

**Leader:** the treatment with more recoveries among the n shown (both get n patients). On a tie, the app says "tie" and reports P(p\_A > p\_B).

## Simulated data

Each round is a fresh simulated trial: secret true rates, n visible patients per treatment, and a locked group of remaining patients.

When the player presses **Start new simulated trial**:

1. Pick a new seed with Math.random and show it ("Simulated trial #48213"). Everything after this uses a seeded generator (mulberry32), so a seed replays the same round.
2. Draw the secret true rates p\_A and p\_B independently and uniformly between the range parameter's low and high. Hide them.
3. For each of the n shown patients per treatment: recovered if a random number is below that treatment's true rate.
4. For each of the R locked patients: simulate an outcome under **both** treatments. Only a simulation can do this; it lets the reveal show what the other treatment would have done.

Parameters change the next round only, so a round in progress never shifts under the player.

| parameter | Default | Range | Why it matters |
| --- | --- | --- | --- |
| Patients shown per treatment (n) | 10 | 1 to 50 | The heart of the question: how sure after n? |
| Patients in the locked test set (R) | 100 | 10 to 500 | How many people live with the decision |
| Range for the secret true rates | 0 to 1 | low 0 to 0.9, high 0.1 to 1, low below high | At 0 to 1 the world matches the flat prior; narrowing it shows what happens when it doesn't |

The defaults are Claude's proposals; you can change them. Call these controls “parameters” or “settings” in the app, never “knobs.”

## The lesson, step by step

The app walks the player through nine steps, the same order a careful decision-maker would follow. Every step ends with a one-line "What just happened" in plain English.

1. **The question.** Shows the question, the story in one sentence, and "Everything here is simulated. This is a learning tool, not medical advice." Button: Start.
2. **Set up the world.** The three parameters, then Start new simulated trial. Message: "The true recovery rates are now hidden from you."
3. **Meet the first n patients.** A grid of patients per treatment, each with an icon and a text label (Recovered / Not recovered). Counts in words: "A: 7 of 10 recovered (simulated)." The leader is named.
4. **Your guess before the model.** A slider from 50% to 100%: "How sure are you that the leader is really better?" The player must press Lock in my guess to continue. One line explains why guessing first matters: it lets the result surprise you.
5. **The model's story.** The story, the formulas (KaTeX), and the belief chart: one curve for A, one for B, with maximum-likelihood guesses as dashed lines. Plain English: the peak is the best guess; the width is how unsure we are.
6. **How sure?** The Bayes answer as one big number, beside the player's locked guess and maximum likelihood's pick ("picks A, cannot say how sure"). A second chart shows how sure Bayes was after each patient, from 1 to n.
7. **Decide.** The player chooses A or B for all R remaining patients. A confirm dialog warns: "This opens the locked test set. You can open it only once for this trial."
8. **Open the locked test set.** Reveals the true p\_A and p\_B, whether the pick was truly better, and recoveries under the chosen treatment versus the other (simulated). Shows the scores (next section).
9. **What it means.** Explain the learning takeaway: a probability answer describes uncertainty under a model's story and assumptions; a small number of patients can leave substantial uncertainty; and a simulated test result is one possible outcome, not a guarantee about future patients. Compare this round's guess with Bayes's answer, show the session history and the made-up example from the planning stage (A 7 of 10, B 5 of 10), and invite the player to explore how the answer changes with a different n. Encourage further learning about probability and decision-making under uncertainty. End with Try again and the AI-use log. Keep the language introductory and remind players that the activity is educational, not medical advice.

**On every screen:** a Start new simulated trial button (with a confirm if a round is in progress), a Step 3 of 9 indicator, and Back and Next buttons. After the locked test set opens, the guess and decision for that round are frozen.

The step 9 takeaway above follows the student's chosen educational purpose for the project.

## Locked test set and score

The locked test set is the R remaining patients of the round. It stays hidden until the player commits at step 7, opens once, and cannot be re-locked; a new trial brings a new locked set.

**Score 1: predicting the locked patients.** Each model predicts a chance q that a patient on the chosen treatment recovers, using only the n shown patients. The score is the log10 likelihood of what the locked patients actually did. Higher is better. The app also shows score ÷ R, so rounds with different R compare fairly.

```latex
\text{score} = \sum_{\text{recovered}} \log_{10} q \;+\; \sum_{\text{not recovered}} \log_{10}(1-q)
```

**The −∞ case.** If all (or none) of the n shown patients recovered, maximum likelihood predicts q = 1 (or 0). One locked patient who does otherwise makes its score −∞. The app shows "−∞: the model said this could not happen, and it did. That is overconfident." Bayes never predicts exactly 0 or 1, so its score stays finite.

**Score 2: scoring "how sure".** Each round ends with one yes-or-no fact: was the leader truly better? A confidence c scores log10(c) if yes and log10(1 − c) if no. The app scores both the Bayes answer and the player's locked guess. Tied rounds are skipped.

**Calibration (optional extension).** Calibration is not required for the core lesson. If included, use the course's average gap as the calibration number and explain calibrated, overconfident and underconfident in plain words; do not add another calibration number.

## Charts, controls and look

Every chart and drawing has a visible title and labelled axes, and every data panel carries a "Simulated" badge.

| Chart | Step | Library | x-axis | y-axis | Extra labels |
| --- | --- | --- | --- | --- | --- |
| Patient grid | 3 | react-icons/fa (FaUserCheck, FaUserTimes) | — | — | Heading "First n patients on A (simulated)", legend, text under each icon |
| Belief curves | 5 | recharts LineChart | Recovery chance p (0 to 1) | Belief (density) | Dashed lines "Max likelihood A: 0.70" and B's |
| How sure, patient by patient | 6 | recharts LineChart | Patients seen per treatment | How sure the leader is better (%) | Reference lines at 50% ("coin flip") and the player's guess |
| Locked test results | 8 | recharts BarChart | Your choice vs the other treatment | Recovered out of R (simulated) | Value printed on each bar |
| Calibration (optional extension) | 9 | recharts BarChart | As appropriate to the average-gap explanation | As appropriate to the average-gap explanation | Explain the course's average gap; omit this chart from the core lesson unless its design is specified |

**Controls.** Parameters are native range inputs with a label, a visible value and aria-valuetext, so arrow keys work. Every action is a real button with a visible 3px focus outline. Confirm dialogs use sweetalert2, which supports Enter, Escape and focus trapping. All text must be at least 16px, every control must have a label and work by keyboard, and contrast must be at least 3:1. Give every chart, patient grid and other drawing a visible title and an accessible text alternative.

**Look.** Body text 18px; nothing below 16px, including chart ticks and legends. A and B differ by colour and by letter label, and B's lines are dashed, so colour is never the only cue. Styling is styled-components, one centred column that works on a phone.

**Formulas.** The checker allows imports from `katex`, but does not allow package subpath imports such as `katex/dist/katex.min.css`. Prefer plain-text formulas. Only use KaTeX if its CSS can be included without a disallowed import and the local checker passes. Never use dangerouslySetInnerHTML.

## Files and technical rules

Five files, each with a different name, uploaded together in the website part of the Final Project submit form.

| File | Holds |
| --- | --- |
| App.tsx | The React app, default-exported: seeded generator, grid math, scores, the nine steps, charts |
| lessonSteps.json | Title, body text and "What just happened" line for each step |
| parameterDefaults.json | Default, min, max and step for each parameter; grid size (1,001) |
| planningExample.json | The made-up example (A 7 of 10, B 5 of 10) and the author's guess (0.60), labelled "made-up example, not data" |
| aiUseLog.json | The running log of what Claude did and what you decided, shown at step 9 in a read-only box for copying |

These are proposed files for implementation, not a list of files already present. Data files are imported directly, for example `import lessonSteps from './lessonSteps.json'`. Every uploaded file must have a different name because the upload may flatten folders. Keep all site files inside `app/`; only that folder is uploaded.

**Rules the app must pass:**

- Imports only from react, recharts, styled-components, react-icons/fa, sweetalert2, katex, and relative paths inside app/. Do not import `katex/dist/katex.min.css` unless the checker explicitly permits it.
- No network: no fetch, XMLHttpRequest or WebSocket, and no outside links for images, scripts or fonts. Use the system font stack.
- None of: eval, new Function, localStorage, cookies, window.open, dangerouslySetInnerHTML, or script, iframe, object or embed tags. Session history lives in React state only, and the app says it clears on reload.
- Under 1 MB of code in total.
- Text at least 16px, a text label on every chart and drawing, every control usable by keyboard.

## Checks before submitting

Tick these off once the app is built.

- [ ] The grid's P(p\_A > p\_B) for the made-up example matches a 100,000-draw simulation to within 1 percentage point.
- [ ] Maximum likelihood with 2 of 2 recovered predicts 1.0, and one locked failure makes its score −∞ with the overconfident message.
- [ ] The locked test set cannot be opened twice, Back cannot reveal it early, and a new trial creates a new one.
- [ ] The same seed replays the same round.
- [ ] Every number that comes from data says "simulated".
- [ ] A keyboard-only run through all nine steps works, with focus always visible.
- [ ] Every chart and drawing has a title, labelled axes where applicable, and an accessible text alternative; no text under 16px; contrast is at least 3:1.
- [ ] A search of the code finds none of the banned words or tags, and only allowed imports.
- [ ] Total size is under 1 MB.
- [ ] The AI-use log is copied out of the app for the submit form.
