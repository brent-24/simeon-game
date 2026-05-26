import Link from "next/link";

// 🏠 This is the HOME PAGE — the first thing you see when you open the game.
// Think of it like the title screen of a video game.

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
      {/* Stars background dots */}
      <div style={{ marginBottom: 16, fontSize: 48 }}>🚀</div>

      <h1
        style={{
          fontSize: "clamp(28px, 6vw, 56px)",
          marginBottom: 8,
          letterSpacing: 2,
          textShadow: "0 0 20px #6699ff",
        }}
      >
        STARBOUND
      </h1>

      <h2
        style={{
          fontSize: "clamp(14px, 3vw, 22px)",
          opacity: 0.7,
          marginBottom: 8,
          fontWeight: "normal",
        }}
      >
        Orion&apos;s Quest
      </h2>

      <p
        style={{
          fontSize: 13,
          opacity: 0.4,
          marginBottom: 48,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        A father &amp; son space adventure
      </p>

      <Link
        href="/game"
        style={{
          background: "linear-gradient(135deg, #1a3a8f, #2563eb)",
          color: "white",
          padding: "18px 48px",
          borderRadius: 8,
          textDecoration: "none",
          fontSize: 20,
          fontWeight: "bold",
          letterSpacing: 2,
          border: "1px solid #4477cc",
          boxShadow: "0 0 20px rgba(37, 99, 235, 0.4)",
          transition: "all 0.2s",
        }}
      >
        ▶ LAUNCH MISSION
      </Link>

      <p style={{ marginTop: 32, opacity: 0.3, fontSize: 12 }}>
        Use WASD or Arrow Keys to pilot your ship
      </p>
    </main>
  );
}
