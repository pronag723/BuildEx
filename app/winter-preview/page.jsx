"use client";

import { useState } from "react";
import WinterPass from "../account/components/WinterPass";

export default function WinterPreview() {
  const [steps, setSteps] = useState(3);
  return (
    <main className="mx-auto max-w-screen-2xl px-4 py-8">
      <h1 className="mb-4 text-xl font-semibold">Предпросмотр зимнего пропуска</h1>
      <WinterPass data={{ steps, quests: [] }} ru />
      <label className="mt-5 flex items-center gap-4 text-sm">
        Пример прогресса
        <input type="range" min="0" max="8" value={steps} className="min-w-0 flex-1"
          onChange={event => setSteps(Number(event.target.value))} />
        {steps} / 8
      </label>
      <p className="mt-3 text-sm text-ink-2">Нажми на этап, чтобы посмотреть награду. Здесь прогресс и баланс аккаунта не меняются.</p>
    </main>
  );
}
