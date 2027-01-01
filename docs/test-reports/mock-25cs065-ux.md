# /dev/mock test report

- OS: Windows 11
- Browser and version: Microsoft Edge Version 159.0.4402.78 (Official build) (64-bit)
- Commit: 416c490

## Checks

| Check | Fruit Slash | Target Rush |
|---|---|---|
| Scoring | Issue: Round result is displayed as raw code instead of a readable scoreboard. | Issue: Round result is displayed as raw code instead of a readable scoreboard. |
| Penalties | Not fully verified | Not fully verified |
| Hit areas | Difficult to hit fruits consistently while moving the pointer and pressing Space. | Targets disappear before clicking, making accurate hits difficult. |
| Timer | Not fully verified | Not fully verified |
| Round end | Round result is displayed in an unreadable code-like format. | Round result is displayed in an unreadable code-like format. |
| Window resize | Not fully verified | Not fully verified |

## Bugs

### 1. Round result is displayed as raw code instead of a proper scoreboard

**Steps:**
1. Open `/dev/mock`.
2. Press F for Fruit Slash or T for Target Rush.
3. Play until the round ends.

**Expected:**
A properly formatted scoreboard displaying player names, individual scores and round results.

**Actual:**
The top-left panel displays code-like text instead of a readable scoreboard.

### 2. Previous player's score disappears when switching players

**Steps:**
1. Open `/dev/mock`.
2. Start either game.
3. Play using Player 1 (press 1).
4. Switch to another player using keys 2, 3 or 4.
5. Observe the displayed scores.

**Expected:**
Each player should have an individual score record. Switching between players should not erase the previous player's score. Scores should be maintained separately for every player throughout the game and displayed together on the scoreboard.

**Actual:**
When switching players, the previous player's score gets erased instead of being retained.

### 3. Unable to replay the same game after switching players

**Steps:**
1. Open `/dev/mock`.
2. Start Fruit Slash or Target Rush using Player 1.
3. Play until the round ends.
4. Switch to another player using keys 2, 3 or 4.
5. Try to start the same game again with the newly selected player.

**Expected:**
After switching players, the newly selected player should be able to play the same game again. Both games should remain accessible regardless of which player is selected. Switching players should not force the user to select a different game.

**Actual:**
After the first player's round ends, switching to another player does not allow the newly selected player to replay the same game. The user has to switch to the other game to continue playing.

## Usability Feedback

- **Game instructions:** The on-screen instructions are difficult to understand quickly. Controls are not presented clearly enough to distinguish which actions belong to Fruit Slash and which belong to Target Rush.

- **Fruit Slash:** Moving the pointer over a fruit and pressing Space simultaneously is difficult. Because both actions require coordination, I could cut only one or two fruits before the remaining fruits fell. This makes gameplay unnecessarily difficult and reduces scoring opportunities.

- **Target Rush:** Targets frequently disappear before I can aim and click. Aiming accurately at the centre is particularly difficult because the target may disappear before I can complete the action.

- **Score tracking:** The game should maintain individual scores for all players instead of resetting or losing a player's score when switching between players.

**Screenshot:** 

https://github.com/user-attachments/assets/02b3b345-f674-4ee4-94b6-b37fe91f5ab5

<img width="1916" height="1022" alt="Screenshot 2027-01-01 211808" src="https://github.com/user-attachments/assets/7a0f885e-6f7c-4a26-87ff-a0590ae8725e" />
<img width="1917" height="1032" alt="Screenshot 2027-01-01 211340" src="https://github.com/user-attachments/assets/f94ed6f0-b272-4110-8798-049aa382e081" />
<img width="1917" height="1025" alt="Screenshot 2027-01-01 211234" src="https://github.com/user-attachments/assets/03ae580f-5575-49d9-b039-feb17fc89472" />
<img width="1143" height="196" alt="Screenshot 2026-12-31 111833" src="https://github.com/user-attachments/assets/6570116f-1acf-4aa8-a3f6-edfc1af4464c" />
