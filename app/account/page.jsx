"use client";

import LatticeLoader from "../components/LatticeLoader";
import { GlassAnchor, GlassButton, GlassLink } from "../../lib/ui/GlassAction";


import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRequireAuth } from "../../lib/auth/useRequireAuth";
import { useScrollLock } from "../../lib/useScrollLock";
import PointsShop from "./components/PointsShop";
import Appearance from "./components/Appearance";
import ColorSettings from "./components/ColorSettings";
import ChatWallpaperSettings from "./components/ChatWallpaperSettings";
import { useAuth } from "../../lib/auth/AuthContext";
import { getSupabaseClient } from "../../lib/supabase/client";
import {
  deleteOwnAccount,
  fetchOnboardingState,
  saveBuilderIdentity,
} from "../../lib/onboarding/api";
import { DISPLAY_NAME_MAX, DISPLAY_NAME_MIN } from "../../lib/onboarding/constants";
import { fetchMyEmailSettings, setEmailOnMessage } from "../../lib/notifications/emailSettings";
import { BUILDER_ONBOARDING_START } from "../../lib/onboarding/state";
import { withBase } from "../home/utils";
import { Icon } from "../../lib/icons";
import Avatar from "../../lib/ui/Avatar";
import PillNav from "./components/PillNav";
import { useAnimatedHeight } from "../../lib/ui/useAnimatedHeight";
import CatalogNavbar from "../builders/components/CatalogNavbar";
import CatalogMobileMenu from "../builders/components/CatalogMobileMenu";
import SiteFooter from "../home/components/SiteFooter";
import CustomerPanel from "./components/CustomerPanel";

import AvatarUploader from "../onboarding/components/AvatarUploader";
import HandleInput from "../onboarding/components/HandleInput";
import TaggedInWorks from "./components/TaggedInWorks";
import OwnerProfileEditor from "./components/profile-editor/OwnerProfileEditor";
import { PROFILE_SCENE_ID } from "../builders/profile/[username]/components/HeaderBackground";
import { useRouter, useSearchParams } from "next/navigation";
import { useT } from "../../lib/i18n/LanguageProvider";

const ACCOUNT_SECTIONS = [
  { key: "profile" },
  { key: "danger" },
  { key: "appearance" },
  { key: "shop" },
];

function SectionTabs({ section, setSection, navigation, className = "mb-3" }) {
  const t = useT();
  return (
    <PillNav
      navigation={navigation}
      className={className}
      ariaLabel={t("account.sections.aria")}
      value={section}
      onChange={setSection}
      items={ACCOUNT_SECTIONS.map(({ key }) => ({
        value: key,
        label: <>
          <span className="sm:hidden">{t("account.sections." + key + "Short")}</span>
          <span className="hidden sm:inline">{t("account.sections." + key)}</span>
        </>,
      }))}
    />
  );
}

function EmailNotificationsSection() {
  const { user } = useAuth();
  const t = useT();
  const [enabled, setEnabled] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const email = user?.email || "";

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    fetchMyEmailSettings().then(({ settings, error: err }) => {
      if (cancelled) return;
      if (err || !settings) setLoadFailed(true);
      else setEnabled(settings.emailOnMessage);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function toggle() {
    if (enabled === null || saving || !user?.id) return;
    const next = !enabled;
    setEnabled(next);
    setSaving(true);
    setError(null);
    const { error: err } = await setEmailOnMessage(user.id, next);
    setSaving(false);
    if (err) {
      setEnabled(!next);
      setError(t("notifications.email.saveFailed"));
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{t("notifications.email.title")}</h2>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor="email-on-message" className="text-sm font-medium text-ink">
            {t("notifications.email.toggleLabel")}
          </label>
          <p id="email-on-message-hint" className="mt-1 max-w-md text-xs leading-relaxed text-ink-2">
            {email
              ? t.rich("notifications.email.toggleHint", {
                  email: <span className="break-all font-medium text-ink">{email}</span>,
                })
              : t("notifications.email.noEmail")}
          </p>
        </div>
        {enabled === null && !loadFailed ? (
          <span className="skeleton mt-0.5 h-6 w-11 flex-shrink-0 rounded-full" aria-hidden="true" />
        ) : (
          <button
            id="email-on-message"
            type="button"
            role="switch"
            aria-checked={Boolean(enabled)}
            aria-describedby="email-on-message-hint"
            disabled={enabled === null || saving || !email}
            onClick={toggle}
            className="switch mt-0.5"
          />
        )}
      </div>

      {(loadFailed || error) && (
        <div role="alert" className="auth-banner auth-banner-error mt-4">
          {error || t("notifications.email.loadFailed")}
        </div>
      )}
    </section>
  );
}

function AccountActionsSection() {
  const { user, profile, signOut } = useAuth();
  const t = useT();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const canDelete = confirmText.trim().toUpperCase() === "DELETE";

  function openConfirm() {
    setConfirmText("");
    setError(null);
    setConfirmOpen(true);
  }

  function closeConfirm() {
    if (deleting) return;
    setConfirmOpen(false);
  }

  async function handleDelete() {
    if (!canDelete || deleting) return;
    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) return;
    setDeleting(true);
    setError(null);
    const { error: err } = await deleteOwnAccount(supabase);
    if (err) {
      setDeleting(false);
      const missingFn =
        err.code === "PGRST202" ||
        /could not find the function|delete_own_account/i.test(err.message || "");
      setError(
        missingFn
          ? t("account.errors.deleteNotEnabled")
          : err.message || t("account.errors.deleteFailed")
      );
      return;
    }
    await signOut("/");
  }

  useEffect(() => {
    if (!confirmOpen) return undefined;
    function onKey(e) {
      if (e.key === "Escape") closeConfirm();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmOpen, deleting]);

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{t("account.actions.title")}</h2>


      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <GlassAnchor href={withBase("/")} className="btn btn-secondary">
          {t("account.actions.browse")}
        </GlassAnchor>
        <GlassButton
          type="button"
          onClick={() => signOut()}
          className="btn btn-secondary"
        >
          <Icon name="logout" size={16} />
          {t("nav.logOut")}
        </GlassButton>
      </div>


      <div className="mt-6 border-t border-line/[0.08] pt-6">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-danger/30 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-danger">{t("account.actions.delete")}</h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-2">
              {t("account.actions.deleteBody")}
            </p>
          </div>
          <GlassButton
            type="button"
            onClick={openConfirm}
            className="btn btn-secondary flex-shrink-0 !text-danger hover:!border-danger/50"
          >
            {t("account.actions.delete")}
          </GlassButton>
        </div>
      </div>


      {confirmOpen && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
        >
          <div
            className="absolute inset-0 bg-black/60"
            onClick={closeConfirm}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-line/10 bg-surface p-6 shadow-pop">
            <h3 id="delete-account-title" className="text-lg font-semibold">
              {t("account.deleteDialog.title")}
            </h3>
            <p className="mt-1.5 mb-5 text-sm leading-relaxed text-ink-2">
              {t("account.deleteDialog.body")}{" "}
              <strong className="font-semibold text-ink">{t("account.deleteDialog.irreversible")}</strong>
            </p>
            <label htmlFor="confirm-delete" className="onb-label block mb-1.5">
              {t.rich("account.deleteDialog.typeToConfirm", {
                word: <span className="font-semibold text-danger">DELETE</span>,
              })}
            </label>
            <input
              id="confirm-delete"
              type="text"
              className="onb-input"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              autoFocus
            />
            {error && (
              <div role="alert" className="auth-banner auth-banner-error mt-4">
                {error}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 mt-6">
              <GlassButton
                type="button"
                onClick={closeConfirm}
                disabled={deleting}
                className="btn btn-ghost"
              >
                {t("common.cancel")}
              </GlassButton>
              <GlassButton
                type="button"
                onClick={handleDelete}
                disabled={deleting || !canDelete}
                className="btn btn-danger"
              >
                {deleting && (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                {deleting ? t("account.deleteDialog.deleting") : t("account.actions.delete")}
              </GlassButton>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}

function AccountHeader({ profile, onSaved }) {
  const { user, updateProfile } = useAuth();
  const t = useT();
  const [editing, setEditing] = useState(false);
  const cardRef = useRef(null);
  useAnimatedHeight(cardRef, editing);

  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || null);
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [handle, setHandle] = useState(profile?.username || "");
  const [handleValid, setHandleValid] = useState(Boolean(profile?.username));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const trimmedName = displayName.trim();
  const nameValid =
    trimmedName.length >= DISPLAY_NAME_MIN && trimmedName.length <= DISPLAY_NAME_MAX;
  const canSave = nameValid && handleValid && !!handle;

  function startEdit() {
    setAvatarUrl(profile?.avatar_url || null);
    setDisplayName(profile?.display_name || "");
    setHandle(profile?.username || "");
    setHandleValid(Boolean(profile?.username));
    setError(null);
    setEditing(true);
  }

  async function save() {
    if (!canSave) return;
    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) return;
    setSaving(true);
    setError(null);
    const { error: err } = await saveBuilderIdentity(supabase, user.id, {
      displayName: trimmedName,
      handle,
      avatarUrl,
    });
    setSaving(false);
    if (err) {
      if (err.code === "23505" || /duplicate|unique/i.test(err.message || "")) {
        setError(t("onboarding.errors.handleTaken"));
        setHandleValid(false);
      } else {
        setError(err.message || t("account.errors.saveFailed"));
      }
      return;
    }
    updateProfile?.({
      avatar_url: avatarUrl ?? null,
      display_name: trimmedName,
      username: handle,
    });
    setEditing(false);
    await onSaved?.();
  }

  return (
    <header ref={cardRef} className="mb-4">


      <div
        className={`flex items-start gap-4 sm:gap-5 ${editing ? "flex-wrap sm:flex-nowrap" : ""}`}
      >
        {editing ? (
          <AvatarUploader
            userId={user?.id}
            value={avatarUrl}
            onChange={setAvatarUrl}
            onError={setError}
            fallbackInitial={(profile?.display_name || "B").charAt(0).toUpperCase()}
            size={88}
          />
        ) : (
          <Avatar
            src={profile?.avatar_url}
            name={profile?.display_name || "B"}
            alt={profile?.display_name || ""}
            className="h-16 w-16 flex-shrink-0 rounded-2xl text-2xl sm:h-20 sm:w-20 sm:text-3xl"
          />
        )}

        <div className="min-w-0 flex-1 self-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="min-w-0 break-words text-xl font-semibold leading-tight tracking-[-0.02em] sm:text-2xl">
              {profile?.display_name || t("onboarding.identity.nameLabel")}
            </h2>
          </div>
          {profile?.username && (
            <p className="mt-1 break-all text-[15px] text-ink-2">@{profile.username}</p>
          )}
        </div>

        <div
          className={`flex flex-shrink-0 items-center gap-2 ${
            editing ? "w-full justify-end sm:w-auto" : ""
          }`}
        >
          {editing ? (
            <>
              <GlassButton
                type="button"
                onClick={() => setEditing(false)}
                className="btn btn-ghost btn-sm"
              >
                {t("common.cancel")}
              </GlassButton>
              <GlassButton
                type="button"
                onClick={save}
                disabled={saving || !canSave}
                className="btn btn-primary btn-sm"
              >
                {saving && (
                  <span className="w-3 h-3 rounded-full border-2 border-accent-fg/30 border-t-accent-fg animate-spin" />
                )}
                {t("common.save")}
              </GlassButton>
            </>
          ) : (
            <GlassButton
              type="button"
              onClick={startEdit}
              className="btn btn-outline btn-sm px-2.5 sm:px-3"
              aria-label={t("account.header.editProfile")}
            >
              <Icon name="pencil" size={14} />
              <span className="hidden sm:inline">{t("account.header.editProfile")}</span>
            </GlassButton>
          )}
        </div>
      </div>

      {editing ? (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="acc-display-name" className="onb-label block mb-1.5">
                {t("onboarding.identity.nameLabel")}
              </label>
              <input
                id="acc-display-name"
                type="text"
                className={`onb-input ${displayName && !nameValid ? "is-error" : ""}`}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value.slice(0, DISPLAY_NAME_MAX))}
                maxLength={DISPLAY_NAME_MAX}
                placeholder={t("onboarding.identity.nameLabel")}
                autoComplete="off"
              />
              <p className="mt-1.5 text-xs text-ink-3">
                {t("account.header.nameHint")} {trimmedName.length}/{DISPLAY_NAME_MAX}
              </p>
            </div>
            <HandleInput
              value={handle}
              onChange={setHandle}
              currentUserId={user?.id}
              onValidityChange={setHandleValid}
              label={t("account.header.handleLabel")}
              hint={t("account.header.handleHint")}
            />
          </div>
        </div>
      ) : null}

      {error && (
        <div role="alert" className="auth-banner auth-banner-error mt-4">
          {error}
        </div>
      )}

    </header>
  );
}

function BecomeABuilderCard() {
  const t = useT();
  return (
    <section className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
      <h2 className="text-base font-semibold">{t("account.become.title")}</h2>
      <GlassLink href={BUILDER_ONBOARDING_START} className="btn btn-primary">
        {t("account.become.cta")}
      </GlassLink>
    </section>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center px-4">
          <LatticeLoader />
        </main>
      }
    >
      <AccountPageInner />
    </Suspense>
  );
}

function AccountPageInner() {
  useRequireAuth();
  const t = useT();
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    status,
    user,
    profile: authProfile,
    profileLoaded,
    refresh: refreshAuthProfile,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigation = useRef({});
  const [section, setSection] = useState(() => searchParams.get("section") || "profile");
  const selectSection = useCallback((nextSection) => {
    setSection(nextSection);

    const url = new URL(window.location.href);
    if (nextSection === "profile") url.searchParams.delete("section");
    else url.searchParams.set("section", nextSection);
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  }, [router]);

  useEffect(() => {
    setSection(searchParams.get("section") || "profile");
  }, [searchParams]);
  const profile = authProfile;
  const [builderProfile, setBuilderProfile] = useState(null);
  const [builderLoaded, setBuilderLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const authProfileRef = useRef(authProfile);
  authProfileRef.current = authProfile;

  const refresh = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !user?.id) return;
    setLoadError(null);
    refreshAuthProfile?.();
    const { builderProfile: bp, error } = await fetchOnboardingState(
      supabase,
      user.id,
      { prefetchedProfile: authProfileRef.current || undefined }
    );
    setBuilderProfile((prev) => (error && !bp ? prev : bp));
    setBuilderLoaded(true);
  }, [user?.id, refreshAuthProfile]);

  useEffect(() => {
    if (status === "authenticated" && user?.id) refresh();
  }, [status, user?.id, refresh]);

  useScrollLock(mobileMenuOpen);

  const isBuilder = Boolean(builderProfile);
  const editorShown = section === "profile" && isBuilder;

  useEffect(() => {
    if (profile && !ACCOUNT_SECTIONS.some((sct) => sct.key === section)) {
      selectSection("profile");
    }
  }, [profile, section, selectSection]);

  if (status === "loading" || (!profile && !profileLoaded)) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <LatticeLoader />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <h1 className="text-lg font-semibold">{t("account.loadError.title")}</h1>
          <p className="mt-2 mb-6 text-sm text-ink-2">
            {loadError || t("account.loadError.body")}
          </p>
          <GlassButton type="button" onClick={refresh} className="btn btn-primary">
            {t("common.tryAgain")}
          </GlassButton>
        </div>
      </main>
    );
  }

  return (
    <div className="catalog-root">
      <CatalogNavbar
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        overScene={editorShown ? PROFILE_SCENE_ID : null}
      />
      <CatalogMobileMenu mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />


      {editorShown ? (
        <OwnerProfileEditor
          onSaved={refresh}
          tabs={<SectionTabs navigation={navigation} section={section} setSection={selectSection} className="" />}
        />
      ) : section === "shop" || section === "appearance" || (isBuilder && section === "danger") ? (
        <main className="account-main">
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-6 lg:px-8">
            <div className="flex min-h-[38px] items-center">
              <SectionTabs navigation={navigation} section={section} setSection={selectSection} className="" />
            </div>
            <div className={section === "shop" ? "section-enter mt-5 space-y-4 [&>*:not(.winter-pass):not(.shop-offers)]:max-w-3xl" : "section-enter mt-5 max-w-3xl space-y-4"}>
              {section === "shop" ? <PointsShop key={profile.id} /> : section === "appearance" ? <>
                <Appearance />
                <ColorSettings />
                <ChatWallpaperSettings />
              </> : <>
              <EmailNotificationsSection />
              <AccountActionsSection />

              <TaggedInWorks userId={profile?.id} />
              </>}
            </div>
          </div>
        </main>
      ) : (
        <main className="account-main">
          <div className="account-column mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-10 lg:px-8">
            <h1 className="mb-4 text-[2rem] font-extrabold leading-none tracking-[-0.03em] sm:text-[2.75rem]">
              {t("account.intro.titleLead")}{" "}
              <span className="accent-word">{t("account.intro.titleAccent")}</span>
            </h1>


            <SectionTabs navigation={navigation} section={section} setSection={selectSection} />

            {section === "profile" &&
              (builderLoaded ? (
                <>
                  <div className="section-enter">
                    <CustomerPanel key={profile.id} profile={profile}><AccountHeader profile={profile} onSaved={refresh} /></CustomerPanel>
                  </div>
                  <div className="space-y-4">

                    <BecomeABuilderCard />
                  </div>
                </>
              ) : (
                <div className="card h-40 skeleton" aria-busy="true" />
              ))}

            {section === "danger" && (
              <div className="section-enter space-y-4">
                <EmailNotificationsSection />
                <AccountActionsSection />
              </div>
            )}
          </div>

        </main>
      )}

      <SiteFooter />
    </div>
  );
}
