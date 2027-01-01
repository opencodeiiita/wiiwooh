# /dev/mock test report

Environment: Windows 11, Google Chrome, upstream snapshot a0cd8b7. Tested locally at /dev/mock.

Played three 10-second rounds of each game using P1 and P2. Switching scenes reset scores.

Fruit Slash: scores finished at 0/0, 40/0, and 0/-20. Fruit hits gave +10; a P2 bomb hit gave -30. Scores stayed with the active player.

Target game: scores finished at 20/0, 0/20, and 0/45. A hit near an edge scored +10; a clear miss did not score. One swing just outside the visible target also scored, so its hit area appears generous.

Timer and round end: the countdown reached zero, turned red near the end, and displayed TIME'S UP with the final scores in both games.

Resize issue: open /dev/mock, press F, then restore and narrow the Chrome window to roughly 584 x 454. The debug controls overlap and obscure the timer. Expected: timer remains readable. Actual: it is covered. The game and scores still reflowed; overlap also appeared in the target scene.

<img width="1092" height="852" alt="image" src="https://github.com/user-attachments/assets/abe1fd31-2041-495c-888e-fa54409dc212" />

An AI assistant performed the tests and prepared this report from observed results.
