import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Paediatric Nephrology Registry",
  description: "Staff data entry tool for the Nephrotic Syndrome and Renal Disorders registry"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
