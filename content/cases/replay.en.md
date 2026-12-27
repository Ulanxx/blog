An editor opens episode five and hears the opening jingle twice. The export assistant just passed all 36 requests in a replay. Both facts fit the same system. To reproduce the contradiction we need a lookup table, twelve episode IDs and one rule about where files come from.

The lab runs a deterministic simulation. There is no audio analysis or model call. This makes it possible to trace exactly which information gave the assistant its answer.

## Write the rule on a cue sheet

Episodes 1 through 6 come from the studio. The assistant normally adds an intro. Episodes 7 through 12 arrive from the mixing desk and are usually ready to go. A saved editor decision for that episode takes priority over the channel rule.

| Episode | Existing intros | Default action | Final count |
| --- | ---: | --- | ---: |
| 1–4 | 0 | Add | 1 |
| 5–6 | 1 | Add | 2 |
| 7–10 | 1 | Keep | 1 |
| 11–12 | 0 | Keep | 0 |

Exactly one intro passes. Each episode appears in three requests, asking for an export, a copy or a delivery. The action is identical across those requests. The wording differs, but an editor’s decision is keyed by episode ID.

## Make a perfect score appear

Choose “By wording.” Hold out one phrasing per episode and build the index from the other two. Repeat for all three phrasings. Each round has 24 examples and 12 tests. Every lookup finds a decision. Episode five gets “keep” from its siblings, so the extra jingle disappears. All 36 requests pass.

Now choose “Shuffle.” The lab uses a fixed shuffle. Only episode seven has all three requests in the same test fold. Its mix already has an intro, so the default happens to work. You still get 36 correct, even with only 33 index hits. A count of exact duplicate prompts would miss the shared episode IDs entirely.

## Remove the shortcut, then put it back

Choose “By episode.” Each fold holds out four complete episodes. No lookup succeeds. Four exceptions now fail three times each, leaving 24 correct. Select episode five to see an extra intro. Select eleven for the opposite error. A single change like “always keep the original” would help one group and hurt the other.

Keep the split and choose “Leaky index.” The lookup table now includes every editor decision, including those held out for testing. The perfect score returns. A reviewer who checks only the split manifest would approve this run.

## Save enough evidence to challenge the result

For each fold, save the test IDs, the IDs actually loaded into the index and the lookup result for each request. Reject a new-episode run if the two ID sets overlap. Rebuild caches from the allowed rows before scoring. Then repeat with an empty index. In this exercise, that control should exactly match the grouped run.

What if the product really does handle repeat exports of known shows? Keep the wording split as a separate measure of consistency on familiar material. Label the grouped result as performance on unseen episodes. Neither score establishes whether the assistant can detect a jingle in audio. That would require a different test and real evidence about the recording.
