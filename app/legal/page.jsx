import LegalIndexView from "./LegalIndexView";

export const metadata = {
  title: "Legal Center | BuildEx",
  description: "The BuildEx terms of use, privacy policy, community and copyright policy, and legal notice.",
  alternates: { canonical: "/legal/" }
};

export default function LegalIndexPage() {
  return <LegalIndexView />;
}
