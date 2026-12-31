Mock Game Testing Report

Issue: #154

Tester: anandmaurya3660-prog

1. Games Tested
Fruit Slash
Target Rush

Both games were tested through the /dev/mock page.

2. Test Cases
Test 1: Scoring
Steps: Played the game and tested hitting fruits and targets.
Expected Result: Scores should update correctly after successful hits.
Actual Result: Scoring behaved as expected.
Status: PASS
Test 2: Penalties
Steps: Tested incorrect hits during gameplay.
Expected Result: Appropriate penalties should be applied.
Actual Result: Penalty behaviour appeared correct.
Status: PASS
Test 3: Hit Areas
Steps: Tested the hit areas of visible game sprites.
Expected Result: Hit detection should correspond to visible sprites.
Actual Result: Hit areas behaved as expected.
Status: PASS
Test 4: Timer
Steps: Played multiple rounds and observed the countdown.
Expected Result: Each round should last 10 seconds.
Actual Result: Timer worked as expected.
Status: PASS
Test 5: Round End
Steps: Allowed multiple rounds to finish.
Expected Result: The game should end the round correctly when the timer expires.
Actual Result: Round-end behaviour worked as expected.
Status: PASS
Test 6: Window Resizing
Steps: Resized the browser window during gameplay.
Expected Result: Game elements should remain properly displayed.
Actual Result: No unexpected layout issues were observed.
Status: PASS
3. Overall Result

All six listed test cases were performed on the mock games.

No bugs were found during testing.

Final Status: PASS

4. Additional Notes

No source code changes were made. This report contains testing observations only.