# One project, cradle to grave: the plan

**Status: approved by the owner on 2026-12-30. Part A (chapters 1 to 4) is built. Parts B and C are not.**

## What the learner does

They run the Pump Test Stand from the first complaint to the last day. In each chapter they make a real item, face a surprise, and take it to a review. What they made in one chapter is what they work with in the next. A weak requirement in chapter 2 comes back to bite them in chapter 7.

| # | Chapter | What they make | Where | The surprise |
|---|---|---|---|---|
| 1 | The complaint (ASR) | The need, four choices, and a pick | Academy | The favorite choice needs a crane |
| 2 | The promise (SRR) | Six requirements, each with a parent and a way to check it | Workbench: Requirements | "Stop fast" has no number |
| 3 | The jobs (SFR) | Who does what, and what connects to what | Workbench: Subsystems, N² Diagram | Nobody owns the stop signal |
| 4 | The software's share (SSR) | The software requirements for the stop | Workbench: Requirements | The three shares add up to 0.7 seconds, not 0.5 |
| 5 | The design (PDR) | The items, what is bought, and the top risks | Workbench: CI Inventory, COTS Records, Risks & Issues | A bought part is about to go out of production |
| 6 | The details (CDR) | One full connection, and the build-to list | Workbench: N² Diagram, Specifications | Two teams drew different plugs |
| 7 | Join it and test it (SIR, TRR) | The order of joining, and the test results | Academy, then Workbench: Requirements | It stops in 0.6 seconds |
| 8 | Prove it (SVR/FCA) | Proof for every requirement, and one honest gap | Workbench: Requirements | A test was run on last month's version |
| 9 | Make twelve (PRR, PCA) | The check of the first unit, and the handover list | Academy | Unit 3 has a different cable |
| 10 | Use it and end it (ISR) | One fix from use, traced back to a requirement, and the plan for the last day | Academy, then Workbench: Risks & Issues | The same sensor fails in four shops |

## Three design engineers, one half second

The stand must stop within 0.5 seconds. That one number runs through the whole project:

- the **software** design engineer gets a share for seeing the button and deciding
- the **electrical** design engineer gets a share for cutting the power
- the **mechanical** design engineer gets a share for slowing the moving parts

Everyone does the main task in each chapter. Then each learner gets one task for their own role. The other roles have tasks, too. A team can split the roles, and one person can take them all.

## How the two apps work together

1. In the Workbench, load a new sample set called **Pump Test Stand: start here**. It holds the project, the roles and the need. The rest is empty.
2. Do the chapter's task there.
3. Export the data with the button that is there today.
4. In the academy, choose that file. The academy checks it and says what is right and what is missing, in plain words.

The file is read on the learner's own computer. Nothing is sent anywhere, and nothing from it is saved. The academy page already blocks all outside connections.

The check can see facts: every requirement has a parent, each one has a way to be checked, the shares add up to 0.5. It can't judge if the words are good. For that, the learner compares with a finished example, or asks a mentor.

**No Workbench?** Each chapter also has a paper version with the same task and a checklist. An LMS or a locked-down computer may not allow the file step.

## What I found in the Workbench

- The export is a plain file with every record in it, so it can be checked.
- Its review steps are SRR, SFR, SSR, PDR, CDR, TRR, SVR and PRR. It has none for ASR, SIR, PCA or ISR. Those chapters start in the academy. Adding them to the Workbench is a separate job.
- **Loading a sample set replaces everything in the Workbench.** Someone with real work in it could lose that work. From version 1.52.0 the Workbench asks first, offers to save a file, and keeps one copy that can be put back. The course says to save first, too.
- Missing fields in a loaded file are filled from the demo data. The new sample set must have every field, or demo text will appear in it.

## Build order

| Part | What | Changes |
|---|---|---|
| A | Chapters 1 to 4, the sample set, and the file check | Both apps |
| B | Chapters 5 to 8 | Academy, and the finished example in the Workbench |
| C | Chapters 9 and 10, the final review, and the role tasks that are left | Academy |

Try part A with two or three real learners before building B. That is the advice in our own course.

## Not part of this

- Real program data. The whole project is made up.
- Scores sent to an LMS.
- The CDRL Subway path. It could show the documents for each chapter as a line of stops. It can join later without changing the chapters.
