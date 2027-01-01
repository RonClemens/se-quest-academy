# Decision log, with references

Use this page to explain a course decision to someone else. Each row says what was decided, by whom, and exactly where the support is.

**Support**
- **Direct:** the source says it.
- **Partial:** the source fits, but does not say all of it.
- **Our choice:** no source found. It is a course decision, and we say so.

Page numbers are the ones printed on the page. Every source marked *opened* was read on 2026-12-28, unless the Sources table gives another date. The wording here is ours. Guidance is not a contract: the Performance Work Statement decides.

## Baselines

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 1 | The functional baseline is approved at **SFR exit** | Owner, 2026-12-28 | [SEG] 5.5, p. 65: under configuration control when the SFR is complete. Repeated in 6.1.6. Workbench model: `FUNCTIONAL` at `SFR` | Direct |
| 2 | The allocated baseline is set at the **PDR** | Owner, 2026-12-28 | [SEG] 5.6, p. 69: the PDR establishes it, and formal control starts there. Repeated in 6.1.6. Workbench model: `ALLOCATED` at `PDR` | Direct |
| 3 | The product baseline starts at the **CDR** and is checked at the **PCA** | Course | [SEG] 5.7, p. 76 (initial product baseline at the CDR, verified at the PCA) and 5.10, p. 86 | Direct |

**Why some people say the functional baseline is set at the SRR.** The guidebook's SRR table (5.4, Table 5-2, p. 63) asks for an *approved* system performance specification at the SRR, and so does this course. That is easy to mistake for the baseline. The same guidebook puts government control of the functional baseline at the SFR.

## Documents

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 4 | The CM plan is due **early**. Its due event is fluid and is not tied to the SRR, the ASR or any other review (replaces the 2026-12-28 answer) | Owner, 2026-12-30 | [SEG] 5.4, Table 5-2, p. 64: government and contractor CM strategies are complete and adequate at the SRR | Partial. That table shows one example of early. "Before the first document you lock" is our wording |
| 4a | The system specification is **approved to exit the SRR**, and controlled as the functional baseline from SFR exit | Owner, 2026-12-28 | [SEG] 5.4, Table 5-2, p. 63: the system performance specification is approved. 5.5, p. 65: control starts at the SFR | Direct. The Workbench model agrees since v1.49.0 |
| 5 | The software development plan is approved to **exit the SSR** | Owner, 2026-12-25 | [SEG] 5.6, PDR table, p. 73: the plan is baselined by the PDR. The SSR comes before the PDR, so this is a little earlier | Partial. The guidebook has no SSR |
| 6 | The SRS is **final at the PDR** | Owner, 2026-12-25 | [SEG] 5.6, PDR table, p. 72: software and interface requirements specifications are complete and baselined | Direct |
| 7 | The software test plan is a draft at the PDR | Course, from the Workbench | [1521B] Appendix D, p. 33: the PDR is held after the test plan is available. Cancelled 1995, history only | Partial. The "outline at the SSR" step is our choice |
| 8 | The interface control document is **approved at the PDR**, with full details by the CDR | Owner, 2026-12-29 | [SEG] 5.6, p. 69: inside and outside interfaces are documented by the PDR, and p. 75: both kinds of ICD are part of the allocated baseline. 5.7, p. 78: interface descriptions complete at the CDR | Direct. The Workbench model agrees since v1.43.0 |
| 8a | The **first draft** of the interface control document is due at the **SRR**, for outside connections. Inside connections are added at the SFR | Owner, 2026-12-29 | [SEG] 5.4, Table 5-2, p. 63: outside interfaces are documented in interface control documents at the SRR | Direct. The Workbench model agrees since v1.43.0 |
| 8b | Write an ICD when the two ends are items with **different owners**, or when one end is outside the system. The same owner needs only a shared section. Inside one item, nothing extra | Owner, 2026-12-29 | [61B] 5.8.1.1, p. 34: sort interfaces by contractor, customer, level and type, and use the simplest approach that works. 5.8.1.2, p. 35: different parties need a legal agreement | Partial. The handbook asks the questions. The rule itself is **our choice** |
| 8c | A subsystem is a job. A configuration item is what you approve and change as one thing, at any level | Owner, 2026-12-29 | [61B] 5.3.1, p. 25: an item can be as big as an aircraft or as small as a test meter. 5.3.1.4, p. 26: reasons to name one | Direct for the item. The subsystem wording is ours |
| 8d | One ICD for each pair of owners, with a section for each connection | Owner, 2026-12-29 | No source found for the number | **Our choice** |
| 8e | ICDs and interface design descriptions stay up to date **through the PCA**, and the audit checks the real connections against them | Owner, 2026-12-29 | [SEG] 5.10, pp. 86 to 87: the as-built system is compared with its technical documents, and changes are in the current design documents | Partial. The guidebook does not name these two documents |
| 8f | The life cycle sustainment plan is a **draft at the SRR**, **approved at the PDR**, then updated | Owner accepted, 2026-12-29 | [SEG] 5.4, p. 63: used at the SRR. 5.6, p. 73: approved by the PDR | Direct |
| 8g | The parts obsolescence (DMSMS) plan is a draft at the SFR and **approved at the PDR** | Owner accepted, 2026-12-29 | [SEG] 5.6, p. 72: in place by the PDR | Direct for the PDR. The SFR draft is our choice |
| 8h | The corrosion plan is a draft at the SFR and approved at the PDR. **Both active DIDs are listed** | Owner accepted, 2026-12-29 | [SEG] pp. 161 to 162: corrosion planning is required | Partial. No review is named. The contract picks the DID |
| 8i | Reliability and maintainability test reports are final at the SVR/FCA. Their procedures are final at the TRR | Owner accepted, 2026-12-29 | [SEG] 5.8, p. 83: reliability and maintainability meet the contract by then | Partial. The procedures are **our choice** |
| 8j | Reliability-centered maintenance documents stay **separate**, though programs often combine them. Analysis: draft PDR, final CDR. Plan: draft CDR, final PCA | Owner accepted, 2026-12-29 | No source found | **Our choice** |
| 8k | Other support and reliability documents: see the table in the Workbench log (`docs/cdrl-path/DECISIONS.md`, entries 91 and 92) | Owner accepted, 2026-12-29 | No source names a review | **Our choice** |

## Engineering the Documentation

A course across all the reviews, asked for by the owner on 2026-12-29: the order and importance of each document, and its purpose as the reason for its place.

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 44 | A document's **purpose** decides which review needs it | Owner, 2026-12-29 | [SEG] 5.4 to 5.10: each review lists the information it needs. No page puts it as a rule | Partial. The rule in these words is ours |
| 45 | What each of the 53 documents is for, and why it sits where it does | Course | Workbench `docs/cdrl-path/cdrl-purposes.json`, copied word for word. The timing has its own sources in the Workbench log and rows 4 to 8k | **Our choice** of words. A first draft for the owner to review |
| 46 | Change the design and its papers together | Course | [SEG] 6.1.6, p. 117: changes go into all affected items and documentation, and the product stays consistent with its documents | Direct |
| 47 | Start from the parent's **draft**. Approve parents first, or plan for an update | Course, from the Workbench | Workbench model: every link starts at `DRAFT`. [SEG] p. 113: requirements trace both ways | **Our choice** for the timing |
| 48 | "42 of the other 52 documents come from the system specification" | Course | Counted from the Workbench links that say "derived from", through every step. A test keeps the number right | Partial. The links are a first draft, and the lesson says so |
| 49 | The customer's plan (SEP) comes before the team's plan (SEMP) | Course | [SEG] p. 53: the SEMP is consistent with the SEP | Direct |
| 50 | The failure analysis starts at the PDR and is finished at the CDR | Course, from the Workbench | [SEG] p. 72: the functional failure analysis is complete at the PDR. P. 78: the failure analysis is complete at the CDR | Direct |
| 51 | Failure analysis feeds support decisions | Course | [SEG] p. 189: it shapes the design for support and the support package | Direct |
| 52 | The course has its own board, "Papers", before the reviews | Course | None | **Our choice** |
| 53 | The five rules, and the ladder picture | Course | Rows 44 to 47, and row 8 for connections | **Our choice** of words |
| 54 | The test master plan (TEMP) is updated at the SFR and approved at the **PDR** (was the SFR) | Recommended by the course, 2026-12-29 | [SEG] pp. 71 and 73: the TEMP is in the PDR criteria. P. 68: Milestone B normally needs a PDR first for major programs | Partial. Page 73 says "drafted", so approval there is **our choice**. The true clock is the program milestones |
| 55 | The draft software product specification (SPS) is due at the **SVR/FCA** (was the CDR) | Recommended by the course, 2026-12-29 | MIL-STD-498, 5.13: the source files and the "as built" design are prepared for handover. Read only as search extracts of public copies | Partial. No source names a review, so this is **our choice** |
| 56 | When a program differs from the usual timing, write down why. The contract wins | Owner, 2026-12-29 | Workbench decision 98: each change needs a reason from a list | Owner's direction |

## The whole life cycle

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 57 | The first audience is new engineers from every discipline. Each role then gets its own path | Owner, 2026-12-30 | | Owner's direction |
| 58 | The defense (DoD) way is the main path, with notes where another standard differs | Owner, 2026-12-30 | [SEG] section 6, p. 91: ISO/IEC/IEEE 15288 covers conception, development, production, use, support and retirement. Adopted, not mandatory | Owner's direction. Direct for the 15288 words |
| 59 | Five stages, each matched to one official phase | Course | [EDS] pp. 27, 34, 45, 56 and 64: MSA, TMRR, EMD, P&D and O&S. Pp. 39, 51 and 61: Milestones A, B and C open the second, third and fourth | Direct for the phases. The plain names are **our choice** |
| 60 | The PDR is shown in stage 2 (TMRR) | Course | [SEG] p. 68: Milestone B normally needs a PDR first. The vendored lifecycle series lists the PDR under EMD, so the two differ | Direct |
| 61 | The PRR is shown in stage 4, as the door to it. The lesson says it is usually held just before the stage starts | Course | [SEG] 5.9, p. 83: it decides if the program is ready to enter low-rate production. The lifecycle series lists it under P&D | Partial. Where it sits on the map is ours |
| 62 | Verification is "built right". Validation is "the right thing" | Course | [SEG] 6.2.6, p. 137, and 6.2.7, p. 138 | Direct |
| 63 | Tailoring changes how a step is done, never whether its question gets an answer | Course | [SEG] section 5, p. 53: tailoring is expected, and the plan records it | Partial. The rule in these words is ours |
| 64 | Which courses each role takes in full, and which it only looks at | Course | The roles come from the SE Workbench lifecycle series | **Our choice.** Needs a check by people in each role |

## Finding the need, to the ASR

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 65 | The ASR comes before a development contract. The SRR is the first review with the builder | Course | [SEG] 5.2, p. 58: a government-to-government understanding, before a development contract is awarded | Direct |
| 66 | The CM plan's row in the document list stays under the SRR only as a guide, marked "due early, no set review" | Course | Row 4. The Workbench model needs an event for every document | **Our choice** |
| 67 | The ASR is a best practice, and a program may leave it out | Course | [SEG] 5.3, p. 60: a best practice review. [EDS] Figure 3-1, p. 22 | Direct |
| 68 | To start: a preferred solution is already picked, with a draft story of use and an early draft specification | Course | [SEG] 5.3, pp. 59 to 60: held after a preferred solution is selected, with a draft CONOPS as an input | Direct |
| 69 | To finish: the reason is written down, neighbors are named, risks have plans, and the first hazard analysis is done | Course | [SEG] Table 5-1, p. 60 | Direct. "The users confirm the need lately" is our wording |
| 70 | The study compares the choices. A leader makes the choice | Course | [EDS] p. 28: the AoA does not recommend one, and the sponsor selects | Direct |
| 71 | Answers that need no new system are tried first | Course | [SEG] 3.5, p. 25: consider materiel and non-materiel solutions | Partial. "First" is ours |
| 72 | Weights are agreed before scoring. Then one is changed to see if the answer holds | Course | [SEG] 6.1.2, p. 104: assess against criteria, then analyze sensitivities | Direct for the steps. The order and the 1 to 5 scale are ours, and all numbers are invented |
| 73 | "ICD" is taught as two papers: the need, and a connection | Course | [SEG] Table 5-1, p. 60, names the Initial Capabilities Document. Rows on the Interface Control Document are above | Direct |
| 74 | The names of the need papers may differ, because the defense needs process changed in 2025 | Course | [SEG] 3.5, p. 25: cites the November 2025 memorandum. Table 5-1 says "or equivalents" | Direct |
| 75 | The early draft specification leaves room for design | Course | [SEG] Table 5-1, p. 60 | Direct |

## The SIR: building and joining

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 76 | The SIR is taught as **optional**. The program's plan decides | Course | [EDS] 3.1.3.3, pp. 46 and 53: the listed reviews are the CDR, SVR/FCA and PRR, with TRRs. [SEG] names no SIR either | Direct for the DoD side. NASA has an SIR (NASA Systems Engineering Handbook, and NPR 7123.1, Table G-9). **We saw the NASA pages only in web search summaries, because their sites are blocked here** |
| 77 | The SIR sits after the CDR and before the TRR | Course, from PKM | PKM review list. NASA places it at the end of final design, before assembly, integration and test | Partial. NASA text seen only in search summaries |
| 78 | Its start and finish lists are the course's own. Late parts are allowed, if the first steps are ready and each late part has a date and another path | Course | [SEG] 6.2.5, p. 136: alternative integration paths should be considered | **Our choice** for the lists. To compare with NPR 7123.1, Table G-9, when it can be read |
| 79 | Join one, check one, with a written integration plan | Course | [SEG] 6.2.5, p. 136: assemble step by step with verification, and programs with a plan are more successful. 6.2.6, p. 137: catch defects before the next level | Direct. "One new thing" and running old checks again are our wording of common practice |
| 80 | What goes in the plan: steps, checks, place, people, tools, dates, plan B | Course | [SEG] 6.2.5, p. 136: stages, other paths, laboratories, personnel, test stands, harnesses, software, schedule | Direct |
| 81 | Four choices for a part that does not match: rework, repair, use as is, scrap | Course | [SEG] 6.2.4, p. 136: document quality issues and corrective actions | Partial. The four names are common practice, not from the guidebook. The lesson says that contracts differ |
| 82 | An early try by users is for learning. It is not validation | Course | [SEG] 6.2.6, p. 137: verification and validation come after integration | **Our choice** to teach it here |
| 83 | The software, mechanical, harness, test, quality and systems roles take this course in full. The others take its two basics | Course | None | **Our choice.** To check with people in those roles |

## Risk and choices

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 84 | A risk might happen. An issue has happened, or surely will | Course | [RIO] 2, p. 7, and 2.6, p. 34 | Direct |
| 85 | A risk is written as "if, then", with the cause if known and no fix inside | Course | [RIO] 2.2.3, p. 13: event, consequence and cause, and no mitigation in the statement | Direct. The guide gives "if, then" as one example, not the only way |
| 86 | Likelihood and consequence run from 1 to 5, in whole numbers. The worst of cost, schedule and performance counts | Course | [RIO] Table 2-2, p. 17, and pp. 17 to 18 | Direct |
| 87 | The low, moderate and high grid is copied from the guide's figure | Course | [RIO] Figure 2-5, p. 19 | Direct, read from the colors in the figure. A program may use its own |
| 88 | Four answers: accept, avoid, transfer, control. A risk that was handed over stays on your list | Course | [RIO] 2.4, pp. 24 to 27 | Direct |
| 89 | Only results bring a risk down | Course | [RIO] 2.4.5, pp. 28 to 29: meetings do not mitigate risks, results do | Direct |
| 90 | The money sum compares chance times cost, with and without the fix | Course | [RIO] 2.3.3, Table 2-3, pp. 19 to 20 | Partial. The guide takes the cost of the fix away from the whole risk. We also count the risk that is left after the fix. All numbers are invented |
| 91 | Safety hazards keep their own scale and grid, and safety fixes go from design down to signs | Course | [882E] Tables I to III and 4.3.4. [RIO] p. 21: also show high safety risks with the program risks | Direct |
| 92 | Opportunities get four answers: pursue now, defer, look again, reject | Course | [RIO] 3, pp. 39 to 40 | Direct. "Look again" is our word for reevaluate |
| 93 | Trade studies: match the effort to the choice, set the rules first, record the guesses, and test how firm the answer is | Course | [SEG] 6.1.2, pp. 103 to 104 | Direct for the steps |
| 94 | Musts are checked before anything is scored. A win by one point is a tie | Course | None found in the guidebooks we opened | **Our choice.** Common practice |
| 95 | Every role takes this course in full | Course | [RIO] 2.2, p. 9: people should name risks at any time in the life cycle | **Our choice** |

## Big jobs, small jobs

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 96 | The program gives a view for large and small programs. A short course comes right after Start here, and the first lesson of each review has a part called "On a small job" | Owner, 2026-12-30: many people do not see the value on smaller products | [SEG] 1.5, p. 10: every program has its own best structure. 6, p. 90: how deep and wide to go depends on the program and its risk | Direct for fitting the work to the job. The tips in each review are **our choice** |
| 97 | The questions stay, and the paper shrinks | Course | [SEG] 6.1.1, p. 96: scale the processes to scope and complexity, and get approval for tailoring with a reason. 6, p. 90: the processes apply to all pathways to some degree | Partial. "Not one question goes away" is our wording |
| 98 | Risk sets how careful to be, not price | Course | [SEG] 1.5, p. 10 names complexity and risk among the factors | Partial. It also names acquisition category, which follows cost. The six signs are **our choice** |
| 99 | The one-page plan has eight lines, and a small job has four stops | Course | [SEG] 5, pp. 50 to 55: choose and tailor the reviews | **Our choice.** The lesson says that the contract comes first |
| 100 | The case for smaller jobs is told honestly. On easier programs, 23% of those that did the least systems engineering were among the best performers, and 52% of those that did the most. On harder ones, 8% and 62% | Course | [SEE] slides 13 to 16. [BVH], summary only: a cost difference of 18% on small software projects and 92% on very large ones | Direct for the numbers. The lesson gives the limits: easier is not the same as small (the middle contract was worth 50.5 million dollars), the programs rated themselves, and going together is not proof of cause |
| 101 | ISO/IEC 29110 is offered as a choice for up to 25 people | Course | Public summaries. The standard was not opened | Partial |

## Plan and measure

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 102 | Break down the product, not the calendar | Course | [SEG] 6.1.1, pp. 97 to 98: product-oriented, no overlap, outcomes and not actions | Direct |
| 103 | Say what will be true first. The date comes last | Course | [SEG] p. 99: the master plan is driven by events. [IMS] 6.6, pp. 49 to 50: events, accomplishments, criteria, tasks | Direct |
| 104 | The longest chain sets the end date, and it can move | Course | [IMS] 5.3.9, pp. 42 to 43 | Direct |
| 105 | Three guesses, joined by counting the likely one four times | Course | [IMS] 5.3.5.2, p. 36: three-point estimate with a weighted average. [SEG] p. 101: best, worst and most likely | Direct for three guesses. The guide gives no weights; four times is the usual PERT formula |
| 106 | Spare time is kept in one place, with a label | Course | None found in the pages we opened | **Our choice.** Common practice |
| 107 | Finished work counts at its planned value, and only when it is finished and checked | Course | [IMS] 5.3.1, p. 30: each work package has an earned value method | Partial. "Almost done is worth zero" is one of several methods, and **our choice** |
| 108 | A good measure can be counted, is checked often, has a plan, and matters to a risk | Course | [SEG] 6.1.3, p. 111: quantifiable, routine, controlled, risk relevant | Direct |
| 109 | Room for a guess gets smaller as you learn: 15, 10, 4 and 0 percent | Course | [SEG] Figure 6-6, p. 112. It also has a 7 percent step that the lesson leaves out | Direct. The guidebook calls these example values |
| 110 | Simple programs may be excused from the formal plan and schedule | Course | [IMS] 2.1, p. 4: the approval authority may waive them for less complex programs | Direct |
| 111 | Every role takes both courses in full | Course | None | **Our choice** |

## Into good hands

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 112 | One course covers the trial with real users, the handover and the end. It shows up in three stages of the program | Course | [SEG] 6.2.7 and 6.2.8, pp. 138 to 139, and 7.7, pp. 165 to 166 | Direct for the topics. Putting them in one course is **our choice** |
| 113 | Real users do the real job in real conditions, and people from outside the team run the final trials on big defense programs | Course | [SEG] 6.2.7, p. 138: operationally realistic conditions, typically independent testers, and end users take part | Direct |
| 114 | Try it early, and again at the end | Course | [SEG] 6.2.7, p. 139: early validation with models and mockups, and final validation on a production-representative system | Direct |
| 115 | A failed need goes back to the requirements. Training is the last answer to a design problem | Course | [882E] 4.3.4: procedures and training come last in the order of fixes for hazards | Partial. The standard says this about safety. Using it for ease of use is ours |
| 116 | People, place, parts and papers are ready on the first day | Course | [SEG] 6.2.8, p. 139: training, support, spares, a prepared site and documents. Table 7-4, p. 188 | Direct for the content. Four groups are ours |
| 117 | IOC means that the first group can use it. FOC means that everyone who should have it can | Course | [EDS] 3.1.3.4, pp. 56 to 57 names both | Partial. The plain meaning is ours. Each program defines its own |
| 118 | Ways to move from old to new, and staying close in the first weeks | Course | [SEG] 6.2.8, p. 139: report and resolve deficiencies found in fielding | Partial. The three ways are **our choice**, from common practice |
| 119 | The end is designed in, from the PDR on | Course | [SEG] 7.7, p. 165: part of the allocated baseline at the PDR, refined at the CDR | Direct |
| 120 | The last day has seven steps, and records are saved before data is wiped | Course | [SEG] 7.7, p. 166. [EDS] 3.1.3.5, p. 68: dispose by the rules, document lessons, archive data | Direct for the content. The order is **our choice** |
| 121 | Five roles take the course in full: program manager, systems, test, safety and sustainment | Course | None | **Our choice** |

## Design engineer roles

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 122 | Mechanical, electrical and software are each a design engineer role. Harness and wiring is its own role | Owner, 2026-12-30, for the three roles | SE Workbench lifecycle series, version 0.2.0 | Direct for the three roles. Keeping harness as a tenth role is **our choice** |
| 123 | All three design engineers take System requirements in full. Electrical also takes System functional review, because power and signals cross every part | Course | None | **Our choice.** Needs a check by people in each role |

## One project, chapters 1 to 4

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 124 | One made-up project runs through every stage. Learners make real items in the SE Workbench, or do it on paper | Owner, 2026-12-30 | `docs/ONE-PROJECT-PLAN.md` | Direct |
| 125 | Every role takes this course in full, and each chapter has one task for each role | Course | None | **Our choice** |
| 126 | Requirements need a parent, a number and a way to check them from the start | Course | [SEG] 5.4, Table 5-2, pp. 63 to 64; 5.5, p. 66; p. 113 (orphans) | Direct for the parent and the check. Doing it on the first day is ours |
| 127 | Each connection names one owner, written in its description | Course | [SEG] pp. 132 to 133 and 5.6, pp. 69 and 75 | Partial. The Workbench has no owner field for a connection, so the words "Owner:" are **our choice** |
| 128 | The 0.5 seconds is split between software, electrical and mechanical, and one person watches the sum | Course | [SEG] 6.1.3, pp. 107 to 112 (measures and margin); pp. 132 to 133 (giving functions to parts) | Partial. The numbers are fictional. 0.4 for the brake matches the bench test in Start here |
| 129 | The file check looks at facts only, runs in the page and keeps nothing | Course | None | **Our choice**, so that a learner's file can't leave the computer |

## Skills

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 130 | Topics such as requirements and functional decomposition stay in the review courses. Skill tags tie them together | Owner, 2026-12-31 | None | Direct |
| 131 | Use the names and five groups of the INCOSE Systems Engineering Competency Framework, first edition, 2018 (36 competencies) | Owner chose INCOSE. Course chose the edition | INCOSE-TP-2018-002-01.0, Annex D, pp. 39 to 74 | Direct. All 36 names and five groups checked against the document, 2026-12-31. Names only, with credit. Its text is not copied. **A second edition came out in 2025, and the list has not been checked against it** |
| 132 | Tag from all five groups, not only "Core" | Course | Handbook 5.1, p. 261 (requirements and architecture sit under the technical group) | Partial: the page describes the groups, not each skill |
| 133 | Which skill each lesson teaches. The "Every role" lessons for the reviews and the Hands course teach Team Dynamics | Course. Owner chose Team Dynamics, 2026-12-31 | `docs/SKILL-TAGS.md` | **Our choice**. Apart from the "Every role" lessons, no person has checked them one by one. 13 are marked as loose fits |
| 134 | A badge says "Explored", and needs three lessons | Course | Handbook 5.1, p. 261 (competence is being able to do the task) | The word follows the source. The number three is **our choice** |

## Quality, and design for the shop and the crew

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 135 | Teach design for manufacturing and design for sustainment at the PDR, while the design is still easy to change | Owner approved the lessons, 2026-12-31. Course chose the place | DoD Producibility and Manufacturability Engineering Guide, May 2024, pp. 39 to 40 and 53 to 55. [SEG] 7.18 and 7.21, pp. 181 to 189 | Direct for producibility at the PDR. The five choices in "Can the crew fix it?" are common practice, and **our choice** |
| 136 | Teach the shop habits under PRR. Say that "GMP" is mostly an FDA term, and that defense contracts often name ISO 9001 or AS9100 | Course | [SEG] 7.14, pp. 175 to 177. FAR 46.202-4. FDA quality pages | [SEG] opened. The FAR and FDA pages: search summaries, **not opened** |
| 137 | Say "ISO 9001" for the certificate. ISO 9000 has the words, and no one is certified to it | Course | ISO 9000 family | Several search summaries agree. **Not opened** |
| 138 | Tie the auditor's questions to lessons that already exist, with no clause numbers | Course | "You already know most of it" | **Our choice** of match. A new edition of ISO 9001 came out in September 2026, so clause numbers would need checking first |
| 139 | List six things that AS9100 adds, and mention IA9100 in a note with its date | Course | AS9100 Rev D. IA9100:2026 | Search summaries, **not opened**. A quality expert should check this lesson |

## Technology readiness

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 9 | **No formal minimum** level at the SRR | Owner, 2026-12-28 | [SEG] 5.4, Table 5-2, p. 64: key technology is identified, its readiness assessed, and a plan made to mature it. No level is named | Direct |
| 10 | Level **6** by the PDR, or a strong plan to get there | Course | [SEG] 5.6, p. 69: the allocated baseline uses technology shown in a relevant environment. [TRA] p. 7 and A.2, p. 49: that is level 6 for a system or subsystem, recommended for Milestone B | Partial. The guidebook gives the condition, not the number. "Or a strong plan" is our choice |

## Closing a review

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 11 | Critical findings are fixed **before** the review closes | Course | [SEG] 5.2, p. 58: criteria met and **all** action items closed before a review counts as complete | Direct. The guidebook is stricter than the course, and the lesson says so |
| 12 | Hard stops at the CDR: PDR findings closed, detailed design complete, interfaces complete | Course | [SEG] 5.7, CDR table: p. 79 (all PDR actions closed), p. 78 (detailed design and interface descriptions complete). P. 77 gives a rule of thumb of 75 to 90 percent of drawings, and 100 percent for critical safety items | Direct |

## At the SFR

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 18 | Every system requirement has an owner by the end | Course | [SEG] Table 5-3, p. 67: the baseline is set by mapping system requirements to lower-level elements | Direct |
| 19 | The jobs and their owners are part of the functional baseline | Course | [SEG] p. 132: the functional architecture is part of the functional baseline. P. 133: functions and subfunctions are allocated | Direct |
| 20 | Every requirement has a way to check it | Course | [SEG] 5.5, p. 66: verification methods are identified for all requirements | Direct |
| 21 | SRR actions are closed before the SFR starts | Course | [SEG] 5.5, p. 66: earlier reviews complete and their action items closed | Direct |
| 22 | Interface requirements are approved by the end | Course, from the Workbench | [SEG] 5.5, p. 65: the functional baseline describes interface characteristics | Partial. The guidebook does not name the document |
| 23 | Groups' own requirements can change without a formal change until the PDR | Course | [SEG] 5.6, p. 69: formal control of the allocated baseline starts at the PDR | Direct |
| 24 | No technology level is named | Course | [SEG] Table 5-3, p. 67 names none | Direct |
| 25 | Orphans: a group requirement needs a parent or a written reason | Course | [SEG] p. 113: tracing both ways keeps lower-level requirements from being orphaned | Direct |

## How the team works

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 36 | Teams are built around a product, with every skill in them | Course, from IPPDTraining | [SEG] 4.1.2, p. 42, and 3.8, p. 33 | Direct |
| 37 | Three hats: team lead, chief engineer, lead systems engineer | Course, from IPPDTraining | [SEG] p. 3 uses "systems engineer" for both engineering roles | **Our choice.** The lesson says so |
| 38 | The change board's chair decides | Course | [61B] 6.1.5, p. 37: the program manager owns the decision and may delegate it | Direct |
| 39 | Two keys to open a review, and the date is not one of them | Course, from IPPDTraining | [SEG] 5.2, p. 58: do not call a review complete too early | Partial. The two keys are **our choice** |
| 40 | Agree on "done" before the work starts | Course, from IPPDTraining | [SEG] p. 27: a full definition of done before a sprint begins (said of software) | Direct for software. We use it for all work |
| 41 | Short cycles, and the contract decides if the big reviews stay | Course | [SEG] 3.8.3, pp. 33 to 35: reviews every two to four weeks in place of milestone gates | Direct for short cycles. "Your contract decides" is ours |
| 42 | Two named owners for each connection, and a regular meeting | Course, from IPPDTraining | [SEG] p. 128: interface control working group | Direct for the meeting. "Two names" is ours |
| 43 | Paired hardware and code stay at the same stage. Meeting habits, comment rules, one home for each fact | Course, from IPPDTraining | No exact source found | **Our choice** |

## Production and service

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 26 | The order is SVR/FCA, then PRR, then PCA | Course | [SEG] 5.9, p. 84: plan to go from the PRR to the PCA. 5.10, p. 86: the PCA comes before the full-rate decision | Direct |
| 27 | A small batch is built before the main batch | Course | [SEG] 5.9, p. 83: low-rate, then full-rate production | Direct. The batch sizes are invented |
| 28 | A shop is judged on steps, people, tools and space, parts, and checks | Course | [SEG] Table 5-7, p. 85 covers all five | Direct for the topics. Sorting them into five is ours |
| 29 | The way of building is proven in a trial run | Course | [SEG] Table 5-7, p. 85: processes are stable and shown on a pilot line | Direct. "Use the real builders" is our advice |
| 30 | The first unit gets a full check, and so do changed parts | Course | [61B] 8.2.1.2, p. 43: inspect the first articles after a change. 8.2.2.2, p. 45: first articles get more than the normal checks | Partial. "Every line of the drawing" is common industry practice (AS9102, not opened) |
| 31 | The PCA uses a unit from the real shop | Course | [SEG] 5.10, p. 86: a production-representative item. [61B] 8.2.2.4, p. 45: normally the first production units | Direct |
| 32 | A part redesigned after the FCA must be shown to meet its requirements | Course | [SEG] 5.10, p. 87. [61B] 8.2.2.3, p. 45 | Direct |
| 33 | The product baseline is **final at the PCA**, and later changes are formal | Course | [SEG] 5.10, p. 86 | Direct |
| 34 | The ISR repeats, and studies failures, aging parts and changes in use | Course, from the Workbench | [EDS] pp. 64 to 68: collect data, assess and correct during use; failure reporting; parts that go out of production; keeping the baseline current | Direct for the work. **Partial for the review:** no guidebook we opened describes an ISR |
| 35 | Look at hazards again with facts from use, and have any new or higher risk accepted | Course | [882E] 4.3.7 and 4.3.8, pp. 14 to 15 | Direct |

## Changes, safety, measurement and audits

| # | Decision | Decided by | Reference | Support |
|---|---|---|---|---|
| 13 | Class I needs government approval first. Class II takes a lighter path | Course | [61B] 6.1.4, p. 37. It sends readers to the DD Form 1692 instructions and GEIA-HB-649 for the detailed tests | Direct for approval. The short list of tests is ours, and those two were not opened |
| 14 | DO-178C and MIL-STD-882E are taught as **separate methods** | Owner, 2026-12-25 | [882E] 4.4, Tables IV to VI: software control category and severity set the level of rigor | Direct for 882E. DO-178C is sold, not free, and was not opened |
| 15 | At least **4 to 1** is a common accuracy ratio | Course | [45662A] 5.2: calibration uncertainty no more than 25 percent of the tolerance. Cancelled 1995. ANSI/NCSL Z540.3 now limits false accepts to 2 percent, with 4 to 1 as the fallback (from public summaries, standard not opened) | Partial. The source is about calibrating instruments. We use the same rule for test measurements |
| 16 | The **SVR and the FCA are one review** with two names | Owner, 2026-12-28 | [SEG] 5.8, pp. 81 to 82: one section and one set of criteria for both, and the names are sometimes used for the same thing at system level. PKM lists FCA as another name for `setr-svr` | Direct at system level. The guidebook also uses FCA for one system element, and the lesson says so |
| 17 | Every requirement is verified. The team **opens** every safety or critical record, every changed or failed one, and some of the rest | Course | [SEG] p. 82: all system requirements verified and documented. No sample size was found there or in [61B] 8.2.2.2, p. 44 | Direct for "every requirement". Which records to open is **our choice** |

## Sources

| Short name | Source | Status |
|---|---|---|
| [SEG] | [Systems Engineering Guidebook, September 2026](https://www.cto.mil/wp-content/uploads/2026/09/SE-Guidebook-2026.pdf), Office of Systems Engineering and Architecture. Public release | Opened |
| [TRA] | [Technology Readiness Assessment Guidebook, October 2026](https://www.cto.mil/wp-content/uploads/2026/12/TRA-Guidebook-2026.pdf) | Opened |
| [EDS] | [Engineering of Defense Systems Guidebook, February 2022, Change 2, October 2024](https://www.cto.mil/wp-content/uploads/2024/10/Eng-Def-Sys-Change2-7October2024-v3.pdf) | Opened, 2026-12-29 |
| [RIO] | [Risk, Issue, and Opportunity Management Guide for Defense Acquisition Programs, September 2023, Change 2.2, December 2023](https://www.cto.mil/wp-content/uploads/2024/05/RIO-2023-2-2.pdf). Public release | Opened, 2026-12-30 |
| [IMS] | [Integrated Master Plan and Integrated Master Schedule Preparation and Use Guide, May 2023, Change 1, October 2024](https://www.cto.mil/wp-content/uploads/2024/10/IMP-IMS-Guide-May2023-C1-Oct2024.pdf). Public release | Opened, 2026-12-30 |
| [SEE] | [Building a Business Case for Systems Engineering: the 2012 SE Effectiveness Study](https://ndia.dtic.mil/wp-content/uploads/2012/system/track114695.pdf), Elm and Brown, 22 October 2012. Slides. The full report (CMU/SEI-2012-SR-009) could not be opened | Opened, 2026-12-30 |
| [BVH] | Boehm, Valerdi and Honour, "The ROI of Systems Engineering: Some Quantitative Results for Software-Intensive Systems," *Systems Engineering* 11(3), pp. 221 to 234, 2008 | **Not opened.** Summary seen through web search |
| [61B] | [MIL-HDBK-61B, Change 1](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=202239), Configuration Management Guidance, 15 August 2025. Active. Guidance only | Opened |
| [882E] | [MIL-STD-882E, Change 1](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=36027), System Safety, 27 September 2023. Active | Opened |
| [1521B] | [MIL-STD-1521B](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=36945), Technical Reviews and Audits, 4 June 1985. **Cancelled 10 April 1995** | Opened, a poor scan |
| [45662A] | [MIL-STD-45662A](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=43107), Calibration Systems Requirements, 1 August 1988. **Cancelled 27 February 1995** | Opened |
| Workbench model | `data-schema/vendored/se-workbench/cdrl-model.json` | In this repo |

DID numbers have their own log: `docs/CDRL-DID.md`. The NAVSEA Technical Review Manual is cited in many lessons, but nobody has opened it during this work, so it is not used as support here.
