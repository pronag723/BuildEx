"use client";


import LatticeLoader from "../../../components/LatticeLoader";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BUILDER_ONBOARDING_START } from "../../../../lib/onboarding/state";

export default function RetiredStylesStep() {
  const router = useRouter();

  useEffect(() => {
    router.replace(BUILDER_ONBOARDING_START);
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <LatticeLoader />
    </main>
  );
}
