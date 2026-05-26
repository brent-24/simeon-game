import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Starbound: Orion's Quest",
  description: "A father and son space adventure game",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, background: "#050520" }}>
        {children}
      </body>
    </html>
  );
}
