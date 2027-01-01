"use client";

import { SitePalette } from "./components/SitePalette";
import { AuthProvider } from "../lib/auth/AuthContext";
import { UnreadProvider } from "../lib/chat/UnreadContext";
import { NotificationsProvider } from "../lib/notifications/NotificationsContext";
import { FavoritesProvider } from "../lib/favorites/FavoritesContext";
import { LanguageProvider } from "../lib/i18n/LanguageProvider";
import LocaleSync from "../lib/i18n/LocaleSync";
import LegalAcceptanceRecorder from "./legal/LegalAcceptanceRecorder";
import { ActivityClock } from "../lib/traffic/ActivityClock";
import TrafficRecorder from "../lib/traffic/TrafficRecorder";

export default function Providers({ children }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <LegalAcceptanceRecorder />
        <SitePalette />
        <TrafficRecorder />
        <ActivityClock />
        <LocaleSync />
        <UnreadProvider>
          <NotificationsProvider>
            <FavoritesProvider>{children}</FavoritesProvider>
          </NotificationsProvider>
        </UnreadProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
