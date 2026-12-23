import LatticeLoader from "../components/LatticeLoader";
import { Suspense } from "react";
import ChatsPage from "./components/ChatsPage";

export const metadata = {
  title: "Messages | BuildEx",
  description: "Your conversations with Minecraft builders and clients on BuildEx.",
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
      <ChatsPage />
    </Suspense>
  );
}
