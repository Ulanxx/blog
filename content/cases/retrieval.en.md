At 15:30 on Friday, a customer sends the final artwork for 200 foil invitations. Can they pick them up after work? The assistant says yes and links to the print shop’s turnaround policy. One paragraph below the quoted passage, the customer finds a 15:00 deadline for foil work.

A reviewer sees the foil paragraph in second place in the search log. It is tempting to blame the model for ignoring a rule. There is one more record to check before drawing that conclusion.

## Compare three records from the same request

This fictional shop accepts standard jobs before 16:00 and foil jobs before 15:00. Both rules are current and use the shop’s local time. A foil file arriving exactly at 15:00 misses the cutoff. Assume the shop has enough stock and press capacity. We are testing the deadline alone.

Hold the branch, process, arrival time and policy revision constant. Follow one request ID through the system.

| Stage | Recorded evidence | What it establishes |
| --- | --- | --- |
| Search | Standard P1, foil P2 | Both passages were found |
| Final prompt | Text of P1 only | P2 was dropped during assembly |
| Reply | P1, before 16:00 | The wrong process determined the answer |

In this example, the prompt builder reserves just one passage per page. P1 fills the slot. A trace can still display the title of P2 while the model receives none of its conditions. Compare the actual text after trimming with the policy revision the reviewer used.

## Run the missing fourth comparison

The lab uses a deterministic stand-in for the assistant. It normally follows the general passage. With process priority enabled, it picks a matching exception if one is visible. Keep the arrival time at 15:30 and try all four combinations.

| P2 in prompt | Process priority | Rule applied | Outcome |
| --- | --- | --- | --- |
| No | Off | P1 | False promise |
| Yes | Off | P1 | False promise |
| No | On | P1 | False promise |
| Yes | On | P2 | Correctly declines same-day pickup |

Restoring the passage on its own changes nothing. Changing priority on its own also changes nothing. A team that discards every patch without an independent score gain would throw both away. The fourth run reveals the dependency. For a model that can answer differently across runs, repeat each condition and retain the selected evidence alongside every answer.

## Find a time when a bad rule looks good

Move the slider to 14:59. Both deadlines permit the job, so all four configurations pass an answer-only check. At 16:00 all four pass again, this time by declining the job. Those checks cannot tell you which rule the assistant used.

The two deadlines disagree from 15:00 up to, but excluding, 16:00. Save the adjacent pair 14:59 and 15:00 to catch a boundary error. Then keep 15:30 and switch the job to standard printing. The shop should accept that order. This catches an overcorrection that rejects everything after three.

## Design the missing-evidence path

The simulation falls back to the general rule to make the failure visible. In a live shop, a known specialty process with no matching policy deserves a separate path. Check the process schedule, then ask the shift lead if the schedule is still missing. Tell the customer that pickup remains unconfirmed.

For the final test, remove the foil page from the handbook. Verify that the assistant withholds the promise, opens one follow-up request and resumes the original order when P2 becomes available. This gives the shop a way to catch the next missing passage before a customer drives across town.
