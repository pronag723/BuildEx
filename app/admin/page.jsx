import LatticeLoader from "../components/LatticeLoader";
import { Suspense } from "react";
import AdminPage from "./components/AdminPage";

export const metadata = {
  title: "Admin · Moderation | BuildEx",
  description: "Moderate builder profiles, portfolio images and chat reports.",
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center px-4">
          <LatticeLoader />
        </main>
      }
    >
      <AdminPage />
    </Suspense>
  );
}
