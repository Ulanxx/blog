The warehouse receives two packing slips for the same order. The assistant sent a request, waited for a response and retried. The first write succeeded just before the connection dropped. To the assistant the retry looked reasonable. To the picker it looked like a second parcel.

The incident is fictional. In the exercise, both versions run against isolated warehouse simulators. No parcel ever leaves the building.

## Reconstruct the four cells

Freeze 100 orders and copy the same starting state into two separate stores. Run the old assistant against one and the candidate against the other. Compare the requested action, the final message and the warehouse ledger for each order. A misleading final message can fail the task even when the write is correct.

| Old version | Candidate | Orders |
| --- | --- | ---: |
| Pass | Pass | 80 |
| Fail | Pass | 6 |
| Pass | Fail | 2 |
| Fail | Fail | 12 |

The old version passed 82 orders. The candidate passed 86. If you only read the totals, you lose the identities of the two newly broken orders. Open these first. Keep the twelve shared failures on a separate list. In this example none of those twelve involves an extra shipment.

## Distinguish a retry from a second effect

For order A, the first request timed out after the warehouse committed shipment S1. The next call returned S2. Both slips are active under the same fulfillment request, which allows a single parcel. Two calls with one shipment ID could have been a safe retry. Two live IDs require investigation.

Carry a stable fulfillment key across retries. Have the warehouse enforce uniqueness for that key. Then replay both a timeout before commit and a timeout after commit. In both runs expect exactly one active shipment and a reply consistent with its state. Include a separate, authorized split shipment with two fulfillment keys so the check permits legitimate parcels.

## Keep the score fixed and change the decision

In the experiment both regressions already fail a message check. Start with the extra slip on A. Block the candidate even though it gained four points. Disable the extra slip and mark B’s receipt missing. You now know B’s reply is wrong but cannot tell whether its write was safe. Hold traffic until you can reconcile the ledger.

Clear both flags. The remaining errors concern wording alone. Under this example policy, a small pilot is allowed. Limit it to a named queue with a fixed order cap and someone watching shipment IDs. Stop on the first unexpected duplicate. A passing sample does not establish a universal safe threshold.

## Rehearse the recovery before the pilot

Pause consumers for the affected queue. Pin new work to the previous version and isolate pending retries. Reconcile S1 and S2 with the warehouse before allowing either job to run again. If neither has left the building, an authorized operator can cancel the redundant slip. If one has shipped, escalate to the fulfillment team and preserve the tracking record.

Write down who owns each unresolved order, which receipt closes it and when the queue can resume. Switching the model back takes care of future decisions. The warehouse still has both slips until someone resolves them.
