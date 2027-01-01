# Mock Game QA Report — `yashuagarwal786`

**Issue:** #154 — BUGHUNTER  
**Repository:** `opencodeiiita/wiiwooh`  
**Tester:** Yash Agarwal  
**GitHub:** [@yashuagarwal786](https://github.com/yashuagarwal786)

---

## 1. Test Environment

| Parameter | Details |
|---|---|
| Operating System | Windows 11 |
| Browser | Google Chrome |
| Test Route | `/dev/mock` |
| Application | wiiwooh |
| Round Duration | 10 seconds |
| Test Type | Functional, Gameplay & UI Testing |

**Tested commit:** Record the exact commit using `git rev-parse HEAD` before submitting.

## 2. Objective

The objective of this testing activity is to identify gameplay, scoring, input-handling, timing and responsive-layout issues in the mock environment before connecting real mobile devices.

The testing scope covers both available game modes:

- Fruit Slash
- Target Rush

Special attention is given to player switching, scoring consistency, penalty handling, hit detection, round completion and window resizing.

## 3. Test Coverage

### A. Keyboard Controls & Player Selection

| Test ID | Test Scenario | Expected Behaviour |
|---|---|---|
| TC-01 | Press `F` | Fruit Slash should open |
| TC-02 | Press `T` | Target Rush should open |
| TC-03 | Press keys `1`–`4` | Selected player should change |
| TC-04 | Switch players repeatedly | Selected player and associated UI should update correctly |
| TC-05 | Switch game modes | Correct game scene should be displayed |

### B. Fruit Slash

**Gameplay checks:**

1. Verify that fruits spawn and appear inside the playable area.
2. Check whether a slash interaction registers when the pointer moves through a fruit.
3. Verify scoring when multiple fruits are hit in one swing.
4. Check whether bomb interactions apply the correct penalty.
5. Verify that the score never becomes negative if the game is expected to clamp it at zero.
6. Check whether the timer reaches zero and ends the round.
7. Verify that the final results are displayed correctly.

**Scoring logic reviewed:**

| Interaction | Score |
|---|---:|
| One fruit | +10 |
| Two fruits | +30 |
| Three fruits | +50 |
| Bomb hit | -30 |

**Important edge cases:**
- Fruit and bomb appearing close together.
- Rapid consecutive slash movements.
- A single swing intersecting multiple fruits.
- Attempting interactions after the round has ended.

### C. Target Rush

**Gameplay checks:**

1. Verify normal target interactions.
2. Check bonus target scoring.
3. Check penalty target scoring.
4. Verify that an already-hit target cannot repeatedly award points.
5. Check whether targets disappear after a successful interaction.
6. Verify score boundaries and round completion.
7. Check whether remaining targets behave correctly when the timer expires.

**Scoring logic reviewed:**

| Target Type | Score |
|---|---:|
| Normal | +10 |
| Bonus | +30 |
| Penalty | -15 |

**Important edge cases:**
- Repeatedly interacting with the same target.
- Hitting targets close to the edge of the playable area.
- Rapid interactions near the end of the round.
- Interacting after the timer reaches zero.

### D. Timer & Round Lifecycle

The round duration is 10 seconds.

The following behaviours should be checked:

- Countdown starts correctly.
- Timer decreases consistently.
- Final countdown feedback is visible.
- Game interactions stop or are ignored after the round ends.
- Results are calculated only once.
- Final scores are displayed as valid values.
- Starting another round does not retain unintended state from the previous round.

### E. Responsive Layout

Test the mock environment at different browser window dimensions.

| Scenario | Expected Behaviour |
|---|---|
| Normal desktop window | Game elements remain aligned |
| Reduced browser width | Elements remain within the visible area |
| Reduced browser height | Timer and important UI remain visible |
| Resize during gameplay | Game elements reposition correctly |
| Resize after round completion | Results message remains centred |
| Repeated resizing | No visual overlap or misplaced elements |

## 4. Potential Issue Requiring Reproduction

**Title:** End-of-round message may become misaligned after browser resizing.

**Affected area:** Fruit Slash — Results Screen

**Reproduction steps:**
1. Open `/dev/mock`.
2. Press `F` to enter Fruit Slash.
3. Allow the round to finish.
4. Resize the browser window after the results message appears.
5. Observe the position of the message.

**Expected result:** The results message should remain centred according to the updated browser dimensions.

**Potential actual result:** The message may retain its original coordinates and appear off-centre.

**Suggested investigation:** Check whether the results text position is recalculated inside the scene's resize/layout handler.

**Status:** Requires independent reproduction before being reported as a confirmed bug.

## 5. Overall Assessment

The mock environment should be evaluated across the complete gameplay lifecycle rather than only checking whether the games open.

The highest-priority areas are:

- Accurate scoring and penalty calculations.
- Reliable hit detection.
- Prevention of duplicate scoring.
- Correct timer and round-end behaviour.
- Consistent player selection.
- Responsive positioning of gameplay
