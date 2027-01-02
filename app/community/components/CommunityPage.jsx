"use client";


import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useScrollLock } from "../../../lib/useScrollLock";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { withBase } from "../../home/utils";
import CatalogNavbar from "../../builders/components/CatalogNavbar";
import CatalogMobileMenu from "../../builders/components/CatalogMobileMenu";
import { CHANNELS, DEFAULT_CHANNEL, channelForKind, channelHref, hasTopics, readLocation, useIsDesktop, useMediaQuery } from "./channels";
import { animateIcons } from './iconPop.mjs';
import CommunitySidebar from "./CommunitySidebar";
import MobileRail from "./MobileRail";
import ChannelHeader from "./ChannelHeader";
import ShowcasePosts from "./ShowcasePosts";
import SavedSection from "./SavedSection";
import RequestsSection from "./RequestsSection";
import AcademyStats from "./AcademyStats";
import DiscussionsSection from "./DiscussionsSection";
import TopicView from "./TopicView";
import PostView from "./PostView";
import RulesSection from "./RulesSection";
import LibrarySection from "./LibrarySection";
import CommunityChat from "./CommunityChat";
import { UnreadContext, useChannelUnread } from "./unread";

const EDGE = 24;
const SWIPE = 72;

function depthOf() {
  return Number(window.history.state?.cDepth) || 0;
}

function isTyping(el) {
  return Boolean(el) && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));
}

function ShellSkeleton() {
  return (
    <main aria-busy="true" className="mx-auto flex w-full max-w-[1440px]">
      <div className="hidden w-60 flex-shrink-0 space-y-3 border-r border-line/[0.08] p-4 lg:block">
        <div className="skeleton h-4 w-32 rounded" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-6 rounded-md" style={{ width: `${60 + ((i * 13) % 35)}%` }} />
        ))}
      </div>
      <div className="flex w-[68px] flex-shrink-0 flex-col items-center gap-2 pt-3 lg:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-12 w-12 rounded-[1.5rem]" />
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-3 p-4 lg:p-6">
        <div className="skeleton h-5 w-40 rounded" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="skeleton h-16 rounded-xl" />
        ))}
      </div>
    </main>
  );
}

function ChannelContent({ channel, rule, onBack, onOpenTopic }) {
  const spec = CHANNELS[channel];
  if (channel === "rules") {
    return <RulesSection rule={rule} onBack={onBack} />;
  }
  if (channel === "showcase") {
    return <ShowcasePosts onBack={onBack} onOpenPost={(id, comments) => onOpenTopic(id, "showcase", comments)} />;
  }
  if (channel === "chat") {
    return <CommunityChat onBack={onBack} />;
  }
  if (channel === "library") {
    return <LibrarySection onBack={onBack} onOpenItem={(id) => onOpenTopic(id, "library")} />;
  }
  if (channel === "saved") {
    return <SavedSection onBack={onBack} onOpenTopic={onOpenTopic} />;
  }
  if (channel === "requests") {
    return <RequestsSection onBack={onBack} />;
  }
  if (channel === "mytopics") {
    return <DiscussionsSection key="mine" channel="mytopics" scope="mine" onBack={onBack} onOpenTopic={onOpenTopic} />;
  }
  return <DiscussionsSection key={channel} channel={channel} kind={spec?.kind ?? null} onBack={onBack} onOpenTopic={onOpenTopic} />;
}

export default function CommunityPage() {
  const t = useT();
  const { status, user } = useAuth();
  const desktop = useIsDesktop();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useScrollLock(mobileMenuOpen);
  const [loc, setLoc] = useState({ channel: null, topic: null, rule: null });
  const [space, setSpace] = useState("home");
  const [topicData, setTopicData] = useState(null);
  const touch = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    const first = readLocation();
    setLoc(first);
    if (first.channel) setSpace(CHANNELS[first.channel].space || "home");
    const onPop = () => {
      moved.current = true;
      setLoc(readLocation());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (status === "unauthenticated" && loc.channel && CHANNELS[loc.channel].auth) {
      window.history.replaceState(window.history.state, "", withBase("/community"));
      setLoc({ channel: null, topic: null, rule: null });
    }
  }, [status, loc.channel]);

  const navigate = useCallback((url, { replace = false } = {}) => {
    const depth = depthOf();
    const state = { ...(window.history.state || {}), cDepth: replace ? depth : depth + 1 };
    window.history[replace ? "replaceState" : "pushState"](state, "", withBase(url));
    moved.current = true;
    setLoc(readLocation());
    window.scrollTo({ top: 0 });
  }, []);

  const go = useCallback((key) => navigate(channelHref(key)), [navigate]);

  const openTopic = useCallback(
    (id, inChannel = null, comments = false) => {
      const ch = inChannel || (hasTopics(loc.channel) ? loc.channel : channelForKind(null));
      setTopicData(null);
      navigate(channelHref(ch, id) + (comments === true ? "#comments" : ""));
    },
    [navigate, loc.channel]
  );

  const goBack = useCallback(() => {
    if (depthOf() > 0) {
      window.history.back();
      return;
    }
    navigate(loc.topic ? channelHref(loc.channel) : "/community", { replace: true });
  }, [loc, navigate]);

  const onTouchStart = (e) => {
    const p = e.touches[0];
    touch.current = p && p.clientX <= EDGE ? { x: p.clientX, y: p.clientY } : null;
  };
  const onTouchEnd = (e) => {
    const start = touch.current;
    touch.current = null;
    const p = e.changedTouches[0];
    if (!start || !p || desktop) return;
    if (p.clientX - start.x > SWIPE && Math.abs(p.clientY - start.y) < 60) goBack();
  };

  useLayoutEffect(() => animateIcons(), []);

  const channel = loc.channel || (desktop ? DEFAULT_CHANNEL : null);
  const topic = loc.topic;
  const showNav = desktop === false && !channel;
  const unread = useChannelUnread(channel, user?.id || null, status !== "loading" && desktop !== null);
  const unreadValue = useMemo(() => ({ unread }), [unread]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.requestAnimationFrame(() => document.getElementById("community-channel")?.focus({ preventScroll: true }));
  }, [loc]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape" && topic) {
        if (mobileMenuOpen || document.querySelector('[aria-modal="true"], .profile-menu.open')) return;
        const el = document.activeElement;
        if (isTyping(el) && el.value) return;
        goBack();
        return;
      }
      if (e.key === "/" && !isTyping(e.target)) {
        const field = [...document.querySelectorAll("[data-channel-search]")].find((x) => x.offsetParent !== null);
        if (!field) return;
        e.preventDefault();
        field.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topic, goBack, mobileMenuOpen]);

  return (
    <div className="catalog-root">
      <CatalogNavbar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <CatalogMobileMenu mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

      <UnreadContext.Provider value={unreadValue}>
      {desktop === null ? (
        <ShellSkeleton />
      ) : showNav ? (
        <main>
          <MobileRail space={space} onPickSpace={setSpace} active={null} onGo={go} />
        </main>
      ) : (
        <main className={channel === "academy" && !topic ? "mx-auto flex w-full max-w-[1740px] flex-wrap xl:flex-nowrap" : "mx-auto flex w-full max-w-[1440px]"} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <CommunitySidebar active={channel} onGo={go} />
          <section
            id="community-channel"
            tabIndex={-1}
            className={channel === "academy" && !topic ? "min-w-0 grow basis-1/2 outline-none" : "min-w-0 flex-1 outline-none"}
            aria-label={topic && topicData?.title ? topicData.title : t(`community.channels.${channel}.name`)}
          >
            {topic ? (
              <>
                <ChannelHeader channel={channel} onBack={goBack} thread={topicData?.title || t("community.shell.topic")} />
                <div className="px-4 pb-6 pt-4 sm:px-6">
                  {channel === "showcase" ? (
                    <PostView key={topic} postId={topic} onBack={goBack} onLoaded={setTopicData} />
                  ) : (
                    <TopicView key={topic} topicId={topic} channel={channel} onBack={goBack} onLoaded={setTopicData} />
                  )}
                </div>
              </>
            ) : (
              <ChannelContent key={channel} channel={channel} rule={loc.rule} onBack={goBack} onOpenTopic={openTopic} />
            )}
          </section>
        {channel === "academy" && !topic && <AcademyStats key={user?.id || "guest"} id={user?.id} status={status} />}
        </main>
      )}
      </UnreadContext.Provider>
    </div>
  );
}
