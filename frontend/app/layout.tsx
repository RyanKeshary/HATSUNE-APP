import type { Metadata } from "next";
import { QueryProvider } from "@/components/providers/QueryProvider";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "HATSUNE | Silent Communication & Biosignal Research Platform",
  description:
    "Human Adaptive Technology for Speech and Neural Expression — sEMG silent articulation signal processing, machine learning classification, and assistive communication.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F5F3EE] font-sans text-[#0B0E14] antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
