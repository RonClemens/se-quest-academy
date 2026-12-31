# Which skill does each lesson teach?

Made by `tools/skills-table.mjs` from `reference/competencies/incose-secf.json`. Change the tags there, not here.

**Draft.** The tags were chosen by hand, and nobody has checked them yet. The skill names come from the INCOSE Systems Engineering Competency Framework, first edition (2018). INCOSE does not run, check or endorse this site. We use its names for the skills. The descriptions, the search words and the choice of skill for each lesson are ours.

## Check these first: 25 loose fits

| Course | Lesson | Main skill | Second skill | Id |
|---|---|---|---|---|
| Base camp | Eight habits that hold it together | Systems Thinking | Planning | `start-habits` |
| Size | Talk with a doubter | Communications | Negotiation | `size-talk` |
| Size | Every role on a small job | Team Dynamics |  | `size-every-role` |
| Team | What does "done" mean? | Monitoring and Control |  | `team-done` |
| Plan | Numbers that hide the truth | Ethics and Professionalism | Monitoring and Control | `num-hide` |
| Hands | Pass on what you learned | Operation and Support | Communications | `end-lessons` |
| Hands | Every role, from trial to last day | Concurrent Engineering |  | `good-every-role` |
| Project | Your project | Life Cycles |  | `proj-start` |
| ASR | Every role, before the contract | Concurrent Engineering |  | `asr-roles` |
| SRR | Every role at the SRR | Concurrent Engineering |  | `srr-every-role` |
| SFR | Every role at the SFR | Concurrent Engineering |  | `sfr-every-role` |
| SSR | Bought and reused software | Acquisition and Supply | Design for... | `ssr-reused-software` |
| SSR | Every role at the SSR | Concurrent Engineering |  | `ssr-every-role` |
| PDR | Wrap-up, and on to the CDR | System Architecting |  | `pdr-summary` |
| PDR | Every role at the PDR | Concurrent Engineering |  | `pdr-every-role` |
| CDR | What the CDR is for | Life Cycles | Design for... | `cdr-intro` |
| CDR | Drawings someone else can build from | General Engineering | Configuration Management | `cdr-build-to` |
| CDR | CDR in five points | Design for... |  | `cdr-summary` |
| CDR | Every role at the CDR | Concurrent Engineering |  | `cdr-every-role` |
| SIR | Making the parts | General Engineering | Quality | `sir-make-the-parts` |
| SIR | Every role puts it together | Concurrent Engineering |  | `sir-every-role` |
| TRR | Every role at the TRR | Concurrent Engineering |  | `trr-every-role` |
| SVR | Every role at the SVR/FCA | Concurrent Engineering |  | `svr-every-role` |
| PRR | Cost and pace | Finance | Project Management | `prr-cost-and-pace` |
| PRR | Every role at the PRR and PCA | Concurrent Engineering |  | `prr-every-role` |

## How well is each skill covered?

"Teaches" counts the lessons where it is the main skill. A badge needs three.

| Group | Skill | Teaches | Touches on | Badge |
|---|---|---|---|---|
| Core | Systems Thinking | 3 | 1 | Yes |
| Core | Life Cycles | 30 | 5 | Yes |
| Core | Capability Engineering | 5 | 4 | Yes |
| Core | General Engineering | 4 | 0 | Yes |
| Core | Critical Thinking | 2 | 3 | No |
| Core | Systems Modeling and Analysis | 2 | 2 | No |
| Technical | Requirements Definition | 17 | 10 | Yes |
| Technical | System Architecting | 11 | 7 | Yes |
| Technical | Design for... | 9 | 5 | Yes |
| Technical | Integration | 6 | 3 | Yes |
| Technical | Interfaces | 10 | 1 | Yes |
| Technical | Verification | 15 | 5 | Yes |
| Technical | Validation | 7 | 1 | Yes |
| Technical | Transition | 6 | 1 | Yes |
| Technical | Operation and Support | 9 | 7 | Yes |
| Management | Planning | 19 | 7 | Yes |
| Management | Monitoring and Control | 29 | 4 | Yes |
| Management | Decision Management | 6 | 8 | Yes |
| Management | Concurrent Engineering | 13 | 1 | Yes |
| Management | Business and Enterprise Integration | **none** | 0 | No |
| Management | Acquisition and Supply | 2 | 1 | No |
| Management | Information Management | 18 | 6 | Yes |
| Management | Configuration Management | 15 | 4 | Yes |
| Management | Risk and Opportunity Management | 17 | 3 | Yes |
| Professional | Communications | 1 | 5 | No |
| Professional | Ethics and Professionalism | 1 | 0 | No |
| Professional | Technical Leadership | 1 | 1 | No |
| Professional | Negotiation | 1 | 2 | No |
| Professional | Team Dynamics | 5 | 3 | Yes |
| Professional | Facilitation | 1 | 0 | No |
| Professional | Emotional Intelligence | **none** | 1 | No |
| Professional | Coaching and Mentoring | **none** | 0 | No |
| Integrating | Project Management | **none** | 1 | No |
| Integrating | Finance | 3 | 1 | Yes |
| Integrating | Logistics | 1 | 2 | No |
| Integrating | Quality | 5 | 3 | Yes |

## Every lesson

| Course | Lesson | Main skill | Second skill | Id |
|---|---|---|---|---|
| Base camp | What is systems engineering? | Systems Thinking |  | `start-what-is-se` |
| Base camp | From first idea to last day | Life Cycles |  | `start-whole-life` |
| Base camp | Down one side, up the other | Life Cycles |  | `start-the-v` |
| Base camp | Find the need | Life Cycles | Capability Engineering | `start-stage-one` |
| Base camp | Define and design | Life Cycles |  | `start-stage-two` |
| Base camp | Build and prove | Life Cycles |  | `start-stage-three` |
| Base camp | Make and hand over | Life Cycles | Transition | `start-stage-four` |
| Base camp | Use, support and retire | Life Cycles | Operation and Support | `start-stage-five` |
| Base camp | What a review is for | Life Cycles | Monitoring and Control | `start-reviews` |
| Base camp | Eight habits that hold it together | Systems Thinking | Planning | `start-habits` |
| Base camp | Who does what? | Team Dynamics |  | `start-people` |
| Base camp | Same road, different speeds | Planning | Life Cycles | `start-tailor` |
| Base camp | Your road from here | Life Cycles |  | `start-summary` |
| Size | "It's too small for all that" | Planning |  | `size-intro` |
| Size | You already do it | Planning |  | `size-already` |
| Size | The questions stay. The paper shrinks | Planning | Information Management | `size-paper` |
| Size | The one-page plan | Planning |  | `size-one-page` |
| Size | Four stops, not twelve | Planning | Life Cycles | `size-four-stops` |
| Size | When a small job is not simple | Risk and Opportunity Management | Planning | `size-when-more` |
| Size | Why big jobs need more | Planning |  | `size-big` |
| Size | Does it pay on a small job? | Critical Thinking | Planning | `size-proof` |
| Size | Talk with a doubter | Communications | Negotiation | `size-talk` |
| Size | Every role on a small job | Team Dynamics |  | `size-every-role` |
| Size | Big jobs, small jobs in six points | Planning |  | `size-summary` |
| Team | One team, many skills | Team Dynamics | Concurrent Engineering | `team-intro` |
| Team | Three hats, three questions | Team Dynamics | Technical Leadership | `team-three-hats` |
| Team | Who gets to say yes? | Technical Leadership |  | `team-who-decides` |
| Team | What does "done" mean? | Monitoring and Control |  | `team-done` |
| Team | Work in short cycles | Concurrent Engineering |  | `team-short-cycles` |
| Team | Two owners for every connection | Interfaces | Team Dynamics | `team-connections` |
| Team | Hardware and software move together | Concurrent Engineering |  | `team-move-together` |
| Team | Check a paper before you send it | Information Management | Quality | `team-check-papers` |
| Team | One home for every fact | Information Management |  | `team-one-home` |
| Team | Meetings that earn their time | Facilitation |  | `team-meetings` |
| Team | How to disagree well | Negotiation | Emotional Intelligence | `team-disagree` |
| Team | Wrap-up, and on to the reviews | Team Dynamics |  | `team-summary` |
| Papers | Two jobs, one story | Information Management |  | `docs-intro` |
| Papers | What is it for? | Information Management |  | `docs-purpose` |
| Papers | Every document has parents | Information Management |  | `docs-parents` |
| Papers | The whole story in order | Information Management | Life Cycles | `docs-order` |
| Papers | Plans come first | Information Management | Planning | `docs-plans` |
| Papers | The paper at the top | Information Management | Requirements Definition | `docs-top` |
| Papers | Agree before you split up | Interfaces | Information Management | `docs-connections` |
| Papers | From words to a real thing | Information Management |  | `docs-build` |
| Papers | The proof chain | Verification | Information Management | `docs-proof` |
| Papers | Papers that ask what if | Design for... | Information Management | `docs-safety` |
| Papers | Papers that keep it running | Operation and Support | Information Management | `docs-support` |
| Papers | One change, many papers | Configuration Management | Information Management | `docs-change` |
| Papers | The five rules | Information Management |  | `docs-summary` |
| Risk | Risk, issue, or opportunity? | Risk and Opportunity Management |  | `risk-intro` |
| Risk | Go and look for risks | Risk and Opportunity Management |  | `risk-find` |
| Risk | Say it with if and then | Risk and Opportunity Management | Communications | `risk-say-it` |
| Risk | How likely is it? | Risk and Opportunity Management |  | `risk-how-likely` |
| Risk | How bad would it be? | Risk and Opportunity Management |  | `risk-how-bad` |
| Risk | Read the grid | Risk and Opportunity Management |  | `risk-grid` |
| Risk | Four answers to a risk | Risk and Opportunity Management |  | `risk-four-answers` |
| Risk | Is the fix worth it? | Risk and Opportunity Management | Decision Management | `risk-worth-it` |
| Risk | Bring it down in steps | Risk and Opportunity Management |  | `risk-burn-down` |
| Risk | One list, one owner each | Risk and Opportunity Management |  | `risk-register` |
| Risk | Keep watching | Risk and Opportunity Management |  | `risk-watch` |
| Risk | Safety has its own rules | Design for... | Risk and Opportunity Management | `risk-safety` |
| Risk | Chase the good things too | Risk and Opportunity Management |  | `risk-good-news` |
| Risk | What are we really choosing? | Decision Management |  | `choice-frame` |
| Risk | Musts and wants | Decision Management |  | `choice-musts` |
| Risk | Facts and guesses | Critical Thinking | Decision Management | `choice-facts` |
| Risk | Push on the answer | Decision Management | Critical Thinking | `choice-push` |
| Risk | Tell it so they can decide | Decision Management | Communications | `choice-tell` |
| Risk | Every role sees different risks | Risk and Opportunity Management | Team Dynamics | `risk-every-role` |
| Risk | Risk and choices in seven points | Risk and Opportunity Management | Decision Management | `risk-summary` |
| Plan | Three questions for any plan | Planning |  | `plan-intro` |
| Plan | Break down the thing | Planning |  | `plan-break-down` |
| Plan | Plan by events, not by dates | Planning |  | `plan-events` |
| Plan | What has to come first? | Planning |  | `plan-order` |
| Plan | Find the longest path | Planning |  | `plan-longest` |
| Plan | Ask for three guesses | Planning |  | `plan-how-long` |
| Plan | Leave some room, and say so | Planning | Risk and Opportunity Management | `plan-room` |
| Plan | When you are late | Monitoring and Control | Planning | `plan-late` |
| Plan | Where a price comes from | Finance |  | `cost-guess` |
| Plan | Planned, done, spent | Monitoring and Control | Finance | `cost-earned` |
| Plan | Pick a few good numbers | Monitoring and Control |  | `num-pick` |
| Plan | One dot tells you nothing | Monitoring and Control |  | `num-trend` |
| Plan | How good is your guess? | Monitoring and Control | Risk and Opportunity Management | `num-room` |
| Plan | Numbers that hide the truth | Ethics and Professionalism | Monitoring and Control | `num-hide` |
| Plan | A line, and a plan for it | Monitoring and Control |  | `num-act` |
| Plan | A whole plan on one wall | Planning |  | `plan-small` |
| Plan | What each role adds | Planning | Team Dynamics | `plan-every-role` |
| Plan | Plan and measure in eight points | Planning | Monitoring and Control | `plan-summary` |
| Hands | It passed. So why does no one use it? | Validation |  | `real-intro` |
| Hands | Pick the right people | Validation |  | `real-users` |
| Hands | Plan a real day | Validation | Planning | `real-day` |
| Hands | Watch, and keep your hands in your pockets | Validation |  | `real-watch` |
| Hands | Don't wait for the real thing | Validation |  | `real-early` |
| Hands | What to do with a surprise | Validation | Requirements Definition | `real-surprise` |
| Hands | A box on a truck is not a gift | Transition |  | `give-intro` |
| Hands | Go and see the place | Transition |  | `give-site` |
| Hands | Teach the job, not the buttons | Transition |  | `give-teach` |
| Hands | Manuals and parts that really work | Transition | Logistics | `give-kit` |
| Hands | The first weeks | Transition | Operation and Support | `give-first-weeks` |
| Hands | Is it time? | Operation and Support |  | `end-intro` |
| Hands | The end starts on the drawing board | Operation and Support | Design for... | `end-design` |
| Hands | The last day, in the right order | Operation and Support |  | `end-day` |
| Hands | Pass on what you learned | Operation and Support | Communications | `end-lessons` |
| Hands | Every role, from trial to last day | Concurrent Engineering |  | `good-every-role` |
| Hands | Into good hands in seven points | Transition | Validation | `good-summary` |
| Project | Your project | Life Cycles |  | `proj-start` |
| Project | Chapter 1: the complaint | Capability Engineering | Decision Management | `proj-complaint` |
| Project | Chapter 2: the promise | Requirements Definition |  | `proj-promise` |
| Project | Chapter 3: the jobs | System Architecting | Interfaces | `proj-jobs` |
| Project | Chapter 4: the software's share | System Architecting | Requirements Definition | `proj-shares` |
| Project | Three engineers, one half second | System Architecting | Negotiation | `proj-half-second` |
| ASR | What the ASR is for | Life Cycles | Capability Engineering | `asr-intro` |
| ASR | Find the gap | Capability Engineering |  | `asr-gap` |
| ASR | Who has a stake? | Requirements Definition | Communications | `asr-people` |
| ASR | Ask, and really listen | Requirements Definition | Communications | `asr-listen` |
| ASR | What would success look like? | Capability Engineering |  | `asr-measures` |
| ASR | The bigger picture | Systems Thinking | Capability Engineering | `asr-bigger-picture` |
| ASR | Do we need a new thing? | Capability Engineering | Decision Management | `asr-no-new-thing` |
| ASR | Give every choice a fair look | Decision Management |  | `asr-options` |
| ASR | Score it so you can explain it | Decision Management |  | `asr-scoring` |
| ASR | Count the whole cost | Finance | Decision Management | `asr-whole-cost` |
| ASR | Can it really work? | Risk and Opportunity Management |  | `asr-proven` |
| ASR | Plan the road ahead | Planning |  | `asr-plan` |
| ASR | The first papers | Information Management |  | `asr-papers` |
| ASR | Every role, before the contract | Concurrent Engineering |  | `asr-roles` |
| ASR | Ready to start, ready to finish | Monitoring and Control |  | `asr-exit` |
| ASR | Wrap-up, and on to the SRR | Capability Engineering | Decision Management | `asr-summary` |
| SRR | What the SRR is for | Life Cycles | Requirements Definition | `srr-intro` |
| SRR | Where the SRR fits | Life Cycles |  | `srr-place-in-sequence` |
| SRR | Are you ready to start? | Monitoring and Control |  | `srr-entry-criteria` |
| SRR | Start with the story of use | Requirements Definition | Capability Engineering | `srr-concept-of-operations` |
| SRR | Four questions for every requirement | Requirements Definition |  | `srr-good-requirements` |
| SRR | Keep the box closed | Requirements Definition | Systems Thinking | `srr-closed-box` |
| SRR | Name every connection | Interfaces | Requirements Definition | `srr-interfaces` |
| SRR | The list everyone agrees to | Configuration Management | Requirements Definition | `srr-functional-baseline` |
| SRR | What the papers should look like | Information Management |  | `srr-documents` |
| SRR | Give every requirement a parent | Requirements Definition |  | `srr-traceability` |
| SRR | Is anything here brand new? | Risk and Opportunity Management |  | `srr-technology` |
| SRR | How one requirement grows up | Requirements Definition |  | `srr-requirement-grows` |
| SRR | Closing the SRR | Monitoring and Control |  | `srr-exit` |
| SRR | Wrap-up, and on to the SFR | Requirements Definition |  | `srr-summary` |
| SRR | Every role at the SRR | Concurrent Engineering |  | `srr-every-role` |
| SFR | What the SFR is for | Life Cycles | System Architecting | `sfr-intro` |
| SFR | Where the SFR fits | Life Cycles |  | `sfr-place-in-sequence` |
| SFR | Are you ready for the SFR? | Monitoring and Control |  | `sfr-entry-criteria` |
| SFR | Break the big job into smaller jobs | System Architecting |  | `sfr-break-it-down` |
| SFR | Draw the jobs in order | Systems Modeling and Analysis | System Architecting | `sfr-function-flow` |
| SFR | Give every job an owner | System Architecting |  | `sfr-find-an-owner` |
| SFR | Write what each group must do | Requirements Definition | System Architecting | `sfr-group-requirements` |
| SFR | See every connection at once | Interfaces | Systems Modeling and Analysis | `sfr-n2` |
| SFR | Which connections need an ICD? | Interfaces |  | `sfr-which-icds` |
| SFR | Connections that matter, and why | Interfaces |  | `sfr-icd-examples` |
| SFR | Plan the proof now | Verification |  | `sfr-plan-the-proof` |
| SFR | Fill in the owner column | Requirements Definition | System Architecting | `sfr-traceability` |
| SFR | The papers at the SFR | Information Management |  | `sfr-documents` |
| SFR | Lock what the system must do | Configuration Management |  | `sfr-baseline` |
| SFR | From job to design | System Architecting |  | `sfr-to-pdr` |
| SFR | Closing the SFR | Monitoring and Control |  | `sfr-exit` |
| SFR | Wrap-up, and on to the software and the design | System Architecting |  | `sfr-summary` |
| SFR | Every role at the SFR | Concurrent Engineering |  | `sfr-every-role` |
| SSR | What the SSR is for | Life Cycles | Requirements Definition | `ssr-intro` |
| SSR | Where the SSR fits | Life Cycles |  | `ssr-place-in-sequence` |
| SSR | Are we ready to hold the SSR? | Monitoring and Control |  | `ssr-entry-criteria` |
| SSR | Splitting software into items | System Architecting | Configuration Management | `ssr-software-items` |
| SSR | From functions to software requirements | Requirements Definition | System Architecting | `ssr-allocation` |
| SSR | Writing good software requirements | Requirements Definition |  | `ssr-behavioral-requirements` |
| SSR | Interfaces: both sides must agree | Interfaces |  | `ssr-interfaces` |
| SSR | The SSR document set | Information Management |  | `ssr-documents` |
| SSR | The traceability matrix at the SSR | Requirements Definition |  | `ssr-traceability` |
| SSR | Bought and reused software | Acquisition and Supply | Design for... | `ssr-reused-software` |
| SSR | Software safety levels | Design for... |  | `ssr-safety-levels` |
| SSR | Security requirements that work | Design for... | Requirements Definition | `ssr-security-requirements` |
| SSR | Finishing the SSR | Monitoring and Control |  | `ssr-exit` |
| SSR | Wrap-up, and on to the PDR | Requirements Definition |  | `ssr-summary` |
| SSR | Every role at the SSR | Concurrent Engineering |  | `ssr-every-role` |
| PDR | What the PDR is for | Life Cycles | System Architecting | `pdr-intro` |
| PDR | Where the PDR fits | Life Cycles |  | `pdr-place-in-sequence` |
| PDR | Are we ready to hold the PDR? | Monitoring and Control |  | `pdr-entry-criteria` |
| PDR | The allocated baseline | Configuration Management |  | `pdr-allocated-baseline` |
| PDR | A home for every requirement | System Architecting |  | `pdr-design-allocation` |
| PDR | Interfaces you can build to | Interfaces |  | `pdr-interface-design` |
| PDR | Make, buy or reuse? | Acquisition and Supply | Decision Management | `pdr-make-buy-reuse` |
| PDR | The PDR document set | Information Management |  | `pdr-documents` |
| PDR | The traceability matrix at the PDR | Requirements Definition | System Architecting | `pdr-traceability` |
| PDR | How could it fail? | Design for... |  | `pdr-failure-analysis` |
| PDR | Weight, power and space budgets | System Architecting | Monitoring and Control | `pdr-budgets` |
| PDR | Changing things after the PDR | Configuration Management |  | `pdr-changes` |
| PDR | Finishing the PDR | Monitoring and Control |  | `pdr-exit` |
| PDR | Wrap-up, and on to the CDR | System Architecting |  | `pdr-summary` |
| PDR | Every role at the PDR | Concurrent Engineering |  | `pdr-every-role` |
| CDR | What the CDR is for | Life Cycles | Design for... | `cdr-intro` |
| CDR | Where the CDR sits | Life Cycles |  | `cdr-place-in-sequence` |
| CDR | Are we ready to hold the CDR? | Monitoring and Control |  | `cdr-entry-criteria` |
| CDR | Drawings someone else can build from | General Engineering | Configuration Management | `cdr-build-to` |
| CDR | Interfaces that match at both ends | Interfaces |  | `cdr-interfaces` |
| CDR | Analyses on the real design | Systems Modeling and Analysis |  | `cdr-analyses` |
| CDR | The CDR document set | Information Management |  | `cdr-documents` |
| CDR | Trace every requirement to the detail | Requirements Definition |  | `cdr-detail-traceability` |
| CDR | Failure modes, reliability and support | Design for... | Operation and Support | `cdr-support-thread` |
| CDR | Finishing the CDR | Monitoring and Control |  | `cdr-exit` |
| CDR | CDR in five points | Design for... |  | `cdr-summary` |
| CDR | Every role at the CDR | Concurrent Engineering |  | `cdr-every-role` |
| SIR | What the SIR is for | Life Cycles | Integration | `sir-intro` |
| SIR | Making the parts | General Engineering | Quality | `sir-make-the-parts` |
| SIR | Check each part alone | Verification |  | `sir-check-alone` |
| SIR | Keep a record of what you built | Configuration Management |  | `sir-build-record` |
| SIR | Build software in small bites | Integration |  | `sir-software-builds` |
| SIR | Choose the order | Integration |  | `sir-order` |
| SIR | Write the integration plan | Integration | Planning | `sir-plan` |
| SIR | Use a stand-in | Integration | Systems Modeling and Analysis | `sir-stand-ins` |
| SIR | Check it before you plug it | Interfaces | Integration | `sir-connections` |
| SIR | Join one, check one | Integration |  | `sir-join-and-check` |
| SIR | Find the fault | General Engineering | Critical Thinking | `sir-find-the-fault` |
| SIR | Let the users try it early | Validation | Integration | `sir-early-look` |
| SIR | Every role puts it together | Concurrent Engineering |  | `sir-every-role` |
| SIR | Are we ready to join it all? | Monitoring and Control |  | `sir-ready` |
| SIR | SIR in five points | Integration |  | `sir-summary` |
| TRR | What the TRR is for | Life Cycles | Verification | `trr-intro` |
| TRR | Where the TRR sits | Life Cycles |  | `trr-place-in-sequence` |
| TRR | Are we ready to hold the TRR? | Monitoring and Control |  | `trr-entry-criteria` |
| TRR | Five things ready together | Verification |  | `trr-five-legs` |
| TRR | Procedures anyone can run | Verification |  | `trr-procedures` |
| TRR | Test what you will ship | Verification | Configuration Management | `trr-test-article` |
| TRR | Equipment accurate enough to trust | General Engineering | Verification | `trr-equipment` |
| TRR | Trace every requirement to a step | Verification | Requirements Definition | `trr-procedure-traceability` |
| TRR | Test safety and failure reporting | Verification | Design for... | `trr-safety-and-failures` |
| TRR | Finishing the TRR | Monitoring and Control |  | `trr-exit` |
| TRR | TRR in five points | Verification |  | `trr-summary` |
| TRR | Every role at the TRR | Concurrent Engineering |  | `trr-every-role` |
| SVR | What the SVR/FCA is for | Verification |  | `svr-intro` |
| SVR | Where the SVR/FCA sits | Life Cycles |  | `svr-place-in-sequence` |
| SVR | Are we ready to hold the SVR? | Monitoring and Control |  | `svr-entry-criteria` |
| SVR | The verification chain | Verification |  | `svr-verification-chain` |
| SVR | Four methods, four kinds of evidence | Verification |  | `svr-methods` |
| SVR | Running the Functional Configuration Audit | Configuration Management | Verification | `svr-fca` |
| SVR | Failures, waivers and deviations | Verification | Configuration Management | `svr-shortfalls` |
| SVR | The evidence column | Verification | Requirements Definition | `svr-evidence-column` |
| SVR | Safety, failure history and maintainability | Design for... | Operation and Support | `svr-safety-and-service` |
| SVR | Finishing the SVR | Monitoring and Control |  | `svr-exit` |
| SVR | SVR/FCA in five points | Verification |  | `svr-summary` |
| SVR | Every role at the SVR/FCA | Concurrent Engineering |  | `svr-every-role` |
| PRR | What the PRR is for | Life Cycles | Quality | `prr-intro` |
| PRR | Where the PRR fits | Life Cycles |  | `prr-place-in-sequence` |
| PRR | Are you ready for the PRR? | Monitoring and Control |  | `prr-entry-criteria` |
| PRR | Five things a shop needs | Quality | Design for... | `prr-ready-to-build` |
| PRR | Prove the way you build it | Quality |  | `prr-process-proof` |
| PRR | Check the first one with care | Quality | Verification | `prr-first-article` |
| PRR | Will the parts keep coming? | Logistics | Acquisition and Supply | `prr-suppliers` |
| PRR | Cost and pace | Finance | Project Management | `prr-cost-and-pace` |
| PRR | Check every unit | Quality | Verification | `prr-unit-checks` |
| PRR | The papers at the PRR | Information Management |  | `prr-documents` |
| PRR | Every role at the PRR and PCA | Concurrent Engineering |  | `prr-every-role` |
| PRR | Closing the PRR | Monitoring and Control |  | `prr-exit` |
| PRR | Wrap-up, and on to the audit | Quality |  | `prr-summary` |
| PCA | What the PCA is for | Configuration Management | Life Cycles | `pca-intro` |
| PCA | Where the PCA fits | Life Cycles |  | `pca-place-in-sequence` |
| PCA | Are you ready for the PCA? | Monitoring and Control |  | `pca-entry-criteria` |
| PCA | Plan what to open | Configuration Management |  | `pca-plan-the-audit` |
| PCA | Go part by part | Configuration Management |  | `pca-part-by-part` |
| PCA | Audit the software too | Configuration Management |  | `pca-software` |
| PCA | When they do not match | Configuration Management |  | `pca-differences` |
| PCA | Lock what the system is | Configuration Management |  | `pca-product-baseline` |
| PCA | The papers at the PCA | Information Management |  | `pca-documents` |
| PCA | Closing the PCA | Monitoring and Control |  | `pca-exit` |
| PCA | Wrap-up, and out into the world | Configuration Management |  | `pca-summary` |
| ISR | What the ISR is for | Life Cycles | Operation and Support | `isr-intro` |
| ISR | The review that repeats | Life Cycles |  | `isr-place-in-sequence` |
| ISR | Are you ready for the ISR? | Monitoring and Control |  | `isr-entry-criteria` |
| ISR | Read what the shops tell you | Operation and Support |  | `isr-field-data` |
| ISR | From report to real fix | Operation and Support | Critical Thinking | `isr-fix-the-cause` |
| ISR | Look at the dangers again | Design for... | Operation and Support | `isr-safety` |
| ISR | When parts stop being made | Operation and Support | Logistics | `isr-aging-parts` |
| ISR | Change it without losing track | Configuration Management | Operation and Support | `isr-changes` |
| ISR | Closing the ISR | Monitoring and Control |  | `isr-exit` |
| ISR | The end, and the start of the next one | Operation and Support | Life Cycles | `isr-summary` |
