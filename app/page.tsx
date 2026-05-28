import Link from "next/link";

export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom, #020210, #0a0a40, #050520)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        fontFamily: "monospace",
        textAlign: "center",
        padding: "20px",
      }}
    >
      <div style={{ marginBottom: 16, fontSize: 48 }}>🚀</div>

      <h1 style={{
        fontSize: "clamp(28px, 6vw, 56px)",
        marginBottom: 8,
        letterSpacing: 2,
        textShadow: "0 0 20px #6699ff",
      }}>
        STARBOUND
      </h1>

      <h2 style={{
        fontSize: "clamp(14px, 3vw, 22px)",
        opacity: 0.7,
        marginBottom: 8,
        fontWeight: "normal",
      }}>
        Orion&apos;s Quest
      </h2>

      <p style={{
        fontSize: 13,
        opacity: 0.4,
        marginBottom: 40,
        letterSpacing: 3,
        textTransform: "uppercase",
      }}>
        A father &amp; son space adventure
      </p>

      <p style={{ fontSize: 14, opacity: 0.6, marginBottom: 28, letterSpacing: 1 }}>
        Choose your side
      </p>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
        <Link href="/game" style={{
          background: "linear-gradient(135deg, #1a3a8f, #2563eb)",
          color: "white",
          padding: "22px 38px",
          borderRadius: 10,
          textDecoration: "none",
          fontWeight: "bold",
          letterSpacing: 2,
          border: "1px solid #4477cc",
          boxShadow: "0 0 24px rgba(37, 99, 235, 0.4)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          minWidth: 210,
        }}>
          <span style={{ fontSize: 36 }}>🚀</span>
          <span style={{ fontSize: 16 }}>FLY THE STARFIGHTER</span>
          <span style={{ fontSize: 11, opacity: 0.55, fontWeight: "normal" }}>
            Pilot Apex-7 vs. walker &amp; tank
          </span>
        </Link>

        <Link href="/swarm" style={{
          background: "linear-gradient(135deg, #2d1a00, #92400e)",
          color: "white",
          padding: "22px 38px",
          borderRadius: 10,
          textDecoration: "none",
          fontWeight: "bold",
          letterSpacing: 2,
          border: "1px solid #b45309",
          boxShadow: "0 0 24px rgba(180, 83, 9, 0.4)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          minWidth: 210,
        }}>
          <span style={{ fontSize: 36 }}>🤖</span>
          <span style={{ fontSize: 16 }}>COMMAND THE SWARM</span>
          <span style={{ fontSize: 11, opacity: 0.55, fontWeight: "normal" }}>
            Lead 50 droids vs. the Starfighter
          </span>
        </Link>
      </div>

      <p style={{ marginTop: 40, opacity: 0.3, fontSize: 11 }}>
        Arrow keys to move · SPACE to fire
      </p>
    </main>
  );
}
