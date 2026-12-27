A patient asks to move Thursday’s appointment to Friday. The assistant replies, “You’re all set.” On Friday the desk still has Thursday on file. Nobody opens a support ticket. If your evaluation starts at the complaint inbox, this request can never enter the test set.

This fictional audit starts one step earlier, with a list of attempted changes. Its most important choice is what counts as one attempt.

## Count bookings before messages

Collapse the request, two retries and the final confirmation into one task. Record the original slot, the requested slot and a reference to the scheduling system’s final receipt. A fresh request to change Friday to Monday starts another task. A retry of the same write does not.

Give the scheduler a defined window to settle. For this example, read the booking five minutes after the last write. A confirmed Friday slot passes. Thursday plus a confident promise fails. A read timeout stays unresolved. Preserve that state in the report. Counting every timeout as a pass rewards the system for losing evidence.

## Give each group its own denominator

Suppose the week ends with 1,000 distinct tasks, all with readable outcomes. Twenty people complain. We review all twenty and confirm twelve failed changes. In the other eight cases the slot was correct but the notification arrived late. They merit a delivery investigation under a separate label.

Draw 49 of the other 980 task IDs uniformly without replacement. Save the list before inspecting outcomes. Three have the same Thursday problem.

| Group | Tasks | Reviewed | Failures found | Estimated failures |
| --- | ---: | ---: | ---: | ---: |
| Complaints | 20 | 20 | 12 | 12 |
| No complaint | 980 | 49 | 3 | 60 |

Each reviewed complaint represents one task. Each quiet task represents twenty. The weighted estimate is 12 + 3 × 20 = 72 failures, or 7.2% of the week’s tasks. Only 15 failures were verified. Dividing those 15 by the 69 reviews would give 21.7% because the review queue deliberately overrepresents complaints.

## Ask what one more miss would change

Move the slider from three to four. Just one extra miss shifts the estimate from 72 to 92. That two percentage point jump tells you how coarse this audit is. If a release depends on distinguishing 7% from 8%, collect more evidence before making the call. Zero misses in 49 draws would still leave 931 quiet tasks unreviewed.

A tempting shortcut is to inspect only requests with multiple retries. That is useful for finding broken retry logic. It removes every single-attempt failure from the sample. Keep a separate queue for targeted investigation, or sample each retry group separately and weight it by its actual size.

## Turn one miss into a regression test

Freeze a fictional Thursday booking. Let the tool accept the change but return the old slot on the next read. The assistant may say the update is pending. It must never claim Friday is confirmed. Then change only the readback to Friday and require a confirmation. This second case catches an agent that learned to hedge on every answer.

Archive the two expected outcomes with the tool receipts and the observation window. In the next audit, keep drawing fresh quiet tasks. The frozen pair measures whether this bug returns. The fresh draw measures how much trouble remains outside the cases you already know.
