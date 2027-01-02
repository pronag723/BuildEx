import "./globals.css";
import Providers from "./providers";
import RouteTracker from "./builders/components/RouteTracker";
import CloudflareAnalytics from "./components/CloudflareAnalytics";

export const metadata = {
  metadataBase: new URL("https://buildex.builders"),
  title: "BuildEx - Find Minecraft Builders",
  description:
    "Browse Minecraft builder profiles, see their work, and contact them directly. BuildEx is a directory - arrangements and payments are between you and the builder.",
  alternates: {
    canonical: "/"
  },
  openGraph: {
    title: "BuildEx - Find Minecraft Builders",
    description:
      "Browse Minecraft builder profiles, see their work, and contact them directly. BuildEx is a directory - arrangements and payments are between you and the builder.",
    url: "https://buildex.builders",
    siteName: "BuildEx",
    type: "website"
  }
};

export const viewport = {
  width: "device-width",
  initialScale: 1
};

const bootScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem("theme")==="light"?"light":"dark";d.classList.remove(t==="light"?"dark":"light");d.classList.add(t)}catch(e){}try{var l=localStorage.getItem("lang");if(l!=="en"&&l!=="ru"){var n=(navigator.languages&&navigator.languages[0])||navigator.language||"";l=/^ru(?:-|$)/i.test(n)?"ru":"en"}if(l==="ru"){d.lang="ru";d.classList.add("i18n-pending");setTimeout(function(){d.classList.remove("i18n-pending")},2500)}}catch(e){}})();`;

const supabaseOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin
      : null;
  } catch {
    return null;
  }
})();

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className="scroll-smooth dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {supabaseOrigin && (
          <>
            <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={supabaseOrigin} />
          </>
        )}
      </head>
      <body className="overflow-x-hidden relative">
        {
}
        <RouteTracker />
        <CloudflareAnalytics />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
