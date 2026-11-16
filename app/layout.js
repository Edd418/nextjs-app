import SidebarLayout from "./components/SidebarLayout";
import "./globals.css";

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: "MyJamJar Project Workspace",
  description: "Manage MyJamJar project management resources.",
  openGraph: {
    title: "MyJamJar Project Workspace",
    description: "Manage MyJamJar project management resources.",
    images: [
      {
        url: "/logo.png",
        width: 800,
        height: 600,
        alt: "App Logo",
      },
    ],
    siteName: "MyJamJar Next.js App",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen text-slate-950 antialiased">
        <SidebarLayout>{children}</SidebarLayout>
      </body>
    </html>
  );
}
