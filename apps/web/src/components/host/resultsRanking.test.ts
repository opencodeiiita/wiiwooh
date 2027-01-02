import { describe, expect, it } from "vitest";
import { rankResults } from "./resultsRanking";
const players = [
  { id: "a", name: "A", color: "sky" },
  { id: "b", name: "B", color: "orange" },
  { id: "c", name: "C", color: "green" },
  { id: "d", name: "D", color: "pink" },
];
const score = (playerId: string, value: number, disconnected = false) => ({ playerId, score: value, disconnected });
describe("rankResults", () => {
  it("sorts descending and preserves seat and disconnected score", () => {
    const result = rankResults(players, [score("a", -5), score("b", 3), score("c", 2), score("d", 1, true)]);
    expect(result.map(r => [r.playerId,r.rank,r.seat,r.disconnected])).toEqual([["b",1,1,false],["c",2,2,false],["d",3,3,true],["a",4,0,false]]);
  });
  it("ranks ties equally, using original seat to break display-order ties", () => {
    expect(rankResults(players, [score("b", 2),score("a", 2),score("c", 0)]).map(r=>[r.playerId,r.rank])).toEqual([["a",1],["b",1],["c",3]]);
  });
  it("handles empty, missing, unknown and invalid results", () => {
    expect(rankResults(players, [])).toEqual([]);
    expect(rankResults(players, [score("x", 100),score("a", NaN),score("b", -8)]).map(r=>r.playerId)).toEqual(["b"]);
  });
});
