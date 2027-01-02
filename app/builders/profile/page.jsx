"use client";


import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import BuilderProfilePage, { BuilderProfileSkeleton } from "./[username]/components/BuilderProfilePage";
import BuilderNotFound from "./[username]/components/BuilderNotFound";
import { fetchBuilderByUsername } from "../data/fetchBuilders";

export default function ProfileByQueryPage() {
  return (
    <Suspense fallback={<BuilderProfileSkeleton />}>
      <ProfileByQuery />
    </Suspense>
  );
}

function ProfileByQuery() {
  const handle = useSearchParams().get("u");
  const [state, setState] = useState({ handle: undefined, builder: null });

  useEffect(() => {
    if (!handle) {
      setState({ handle, builder: null });
      return undefined;
    }

    let cancelled = false;
    fetchBuilderByUsername(handle).then(({ builder: row }) => {
      if (cancelled) return;
      setState({ handle, builder: row || null });
    });

    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (state.handle !== handle) return <BuilderProfileSkeleton />;

  if (!state.builder) return <BuilderNotFound />;

  return <BuilderProfilePage key={state.builder.id} builder={state.builder} />;
}
