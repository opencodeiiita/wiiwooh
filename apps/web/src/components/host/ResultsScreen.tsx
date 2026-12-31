
interface Player {
  id: string;
  name: string;
  color: string;
}

interface Result {
  playerId: string;
  score: number;
  disconnected: boolean;
}

interface ResultsScreenProps {
  players: Player[];
  results: Result[];
  onBackToLobby: () => void;
}

export default function ResultsScreen({
  players,
  results,
  onBackToLobby,
}: ResultsScreenProps) {
  const sortedResults = results
    .map((result) => ({
      ...result,
      player: players.find((p) => p.id === result.playerId),
    }))
    .filter((item) => item.player !== undefined)
    .sort((a, b) => b.score - a.score);

  let previousScore: number | null = null;
  let currentRank = 0;

  const rankedResults = sortedResults.map((item, index) => {
    if (item.score !== previousScore) {
      currentRank = index + 1;
    }

    previousScore = item.score;

    return { ...item, rank: currentRank };
  });

  const winner = rankedResults[0];

  const cardStyle = {
    background: "#141626",
    border: "1px solid #292d43",
    borderRadius: "18px",
    padding: "24px",
    minWidth: 0,
    color: "white",
  } as const;

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0d0f14",
        color: "white",
        padding: "30px",
        fontFamily: "Arial, sans-serif",
        boxSizing: "border-box",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderBottom: "1px solid #292d43",
          paddingBottom: "20px",
        }}
      >
        <h2 style={{ margin: 0 }}>📱 wiiwooh</h2>
        <span style={{ color: "#a0a5ba" }}>GAME RESULTS</span>
      </header>

      <section style={{ textAlign: "center", margin: "35px 0" }}>
        <p style={{ color: "#9298ad", letterSpacing: "3px" }}>
          FRUIT SLASH / PARTY
        </p>

        <h1 style={{ fontSize: "clamp(32px, 6vw, 64px)", margin: 0 }}>
          {winner ? `${winner.player!.name} wins!` : "Round Results"}
        </h1>
      </section>

      {rankedResults.length === 0 ? (
        <p style={{ textAlign: "center", color: "#a0a5ba" }}>
          No results available yet.
        </p>
      ) : (
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
            gap: "20px",
            maxWidth: "1100px",
            margin: "auto",
            alignItems: "center",
          }}
        >
          {rankedResults.map((item) => (
            <article
              key={item.playerId}
              style={{
                ...cardStyle,
                borderTop: `4px solid ${item.player!.color}`,
                border:
                  item.rank === 1
                    ? "2px solid #6650ff"
                    : "1px solid #292d43",
                borderTopColor: item.player!.color,
                minHeight: "230px",
                opacity: item.disconnected ? 0.75 : 1,
              }}
            >
              <h2 style={{ color: item.player!.color }}>
                {String(item.rank).padStart(2, "0")}
              </h2>

              <p style={{ color: item.player!.color }}>
                {item.player!.name}
              </p>

              <h2 style={{ fontSize: "clamp(32px, 5vw, 52px)", margin: "15px 0" }}>
                {item.score.toLocaleString()}
              </h2>

              <span style={{ color: "#9298ad", letterSpacing: "2px" }}>
                POINTS
              </span>

              {item.rank === 1 && (
                <p style={{ color: "#13d4b1", fontWeight: "bold" }}>
                  ✓ WINNER
                </p>
              )}

              {item.disconnected && (
                <p style={{ color: "#ff5555", fontWeight: "bold" }}>
                  ⚠ DISCONNECTED
                </p>
              )}
            </article>
          ))}
        </section>
      )}

      <div style={{ textAlign: "center", marginTop: "35px" }}>
        <button
          onClick={onBackToLobby}
          style={{
            background: "#5540ed",
            color: "white",
            border: "none",
            borderRadius: "12px",
            padding: "16px 35px",
            fontSize: "17px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          ← Back to Lobby
        </button>
      </div>
    </main>
  );
}
