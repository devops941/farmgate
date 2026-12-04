import type { Metadata } from "next";
import { Plus_Jakarta_Sans, DM_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";
import { MainWrapper } from "@/components/MainWrapper";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "FarmGate Connect | Direct Farm-to-Buyer Produce Exchange",
  description:
    "Connect directly with local farmers for fresh produce, transparent pricing, atomic stock reservation, and traceable pickup fulfilment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${dmSans.variable}`}>
      <body className="min-h-screen bg-[#F4F0E7] text-[#242B28] antialiased">
        <Providers>
          <Navbar />
          <MainWrapper>{children}</MainWrapper>
        </Providers>
      </body>
    </html>
  );
}
