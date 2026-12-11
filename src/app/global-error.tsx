"use client";

/**
 * Last-resort boundary for errors thrown by the root layout itself.
 * It replaces the whole document, so it must render <html>/<body> and
 * cannot rely on providers, fonts, or Tailwind theme variables.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0a0a0a",
          color: "#fafafa",
          textAlign: "center",
        }}
      >
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 8 }}>NetViz Studio hit an unexpected error</h1>
          <p style={{ opacity: 0.7, marginBottom: 24 }}>Please try again. If the problem persists, reload the page.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              background: "#3b82f6",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
