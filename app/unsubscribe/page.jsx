import UnsubscribeView from "./UnsubscribeView";

export const metadata = {
  title: "Email preferences | BuildEx",
  description: "Turn BuildEx message emails off or back on.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <UnsubscribeView />;
}
