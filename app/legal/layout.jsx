import SiteFooter from "../home/components/SiteFooter";
import LegalHeader from "./LegalHeaderControls";

export default function LegalLayout({ children }) {
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <LegalHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
