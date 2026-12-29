# Team course: what we kept from IPPDTraining

Owner decision: keep only the **lasting ideas**. This page says what came across, what did not, and why.
Status: **not yet reviewed by a subject-matter expert.** An AI session wrote it. `meta.reviewed` is empty on every document.

The course has its own stop on the map, called **Team**, right after Base camp. It belongs to no single review, because the ideas help at all of them. In the content files, its region is `program`.

## What came across

| Source page | Lasting idea | Here |
|---|---|---|
| `agile-ippd-recommendation`, `se-team-org-recommendation` | One team per product, with every skill in it | `team-intro` |
| `ce-lse-role-definition`, `pm-management-structure` | Who leads, who decides what is right, who guards how it is done | `team-three-hats`, `team-who-decides`, `team-disagree` |
| `definition-of-done` | Agree what done means. Requirements come before drawings | `team-done`, `rate-a-task` |
| `sprint-cadence`, `agile-ippd-recommendation`, `art-rte-structure` | Short cycles that end in something you can show | `team-short-cycles` |
| `fw-hw-integration` | Three kinds of connection. Hardware and its code move together | `team-connections`, `team-move-together` |
| `cdrl-review-framework`, `cm-plm-alignment` | Settle every comment. Two sign-offs: content and steps | `team-check-papers` |
| The tools reference page | One tool, one job. A task in a message is not tracked | `team-one-home` |
| `meeting-bands`, `meeting-ownership-reference`, `meeting-structure-recommendation` | Meetings with a purpose, run by someone who can decide. Quiet time | `team-meetings` |

New: 7 bosses, 2 quests, 7 idea cards, the track `working-as-one-team` and its final challenge. The example is the made-up Pump Test Stand, and every person's name is made up.

## What we left out

- Program detail: teams, people, suppliers, tools in use, meeting times, customer matters and recovery plans.
- `recovery-program-context`, `customer-meetings` and `po-rte-interaction`: tied to one program at one time.
- Method labels such as "release train engineer" and "program increment". The ideas are here in plain words. Teams that use a named method can still do so.
- Set numbers, such as 25-minute meetings and two-day planning events. They are habits, not rules.
- The chat helper and the calendar file.

## Where the source and the course differ

References are in `docs/DECISIONS.md`, rows 36 to 43.

| Topic | IPPDTraining said | Course says | Why |
|---|---|---|---|
| Who decides at the change board | The chief engineer chairs it and decides | The chair decides. On defense programs that is the program manager, who may hand it on | MIL-HDBK-61B, 6.1.5, p. 37 |
| Who accepts a safety risk | The chief engineer accepts technical risk | For **safety**, the person the safety plan names | MIL-STD-882E, 4.3.7, p. 14 |
| Goals that end a set of cycles | Matched to one program's builds | Made-up goals for the Pump Test Stand | No program detail |

## What happens to the IPPDTraining repo

Nothing was changed there. Whether to archive it is the owner's choice.
