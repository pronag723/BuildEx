"use client";

import { Compass, Mountain, Tent, Feather, Bird, Anchor, Fish, Shell, Sailboat, Sun, Telescope, Orbit, Rocket, Eclipse, Satellite, Castle, Shield, Sword, Crown, Snowflake, TreePine, Check, Gem, Moon, Flame, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "../supabase/client";

// Collect requests from cards and chat rows into one query per batch.
const pending = new Map();
async function flush() {
  const batch = new Map(pending);
  pending.clear();
  const ids = [...batch.keys()];
  while (ids.length) {
    const group = ids.splice(0, 80);
    const { data } = await getSupabaseClient().from("profile_identity").select("*").in("profile_id", group);
    const rows = new Map(data?.map(row => [row.profile_id, row]));
    for (const id of group) batch.get(id).forEach(fn => fn(data ? rows.get(id) || { profile_id: id, verified: false } : { profile_id: id, failed: true }));
  }
}

export function useColors(id) {
  const [row, setRow] = useState();
  useEffect(() => {
    if (!id || !getSupabaseClient()) return;
    if (!pending.size) setTimeout(flush, 0);
    if (!pending.has(id)) pending.set(id, new Set());
    const subscribers = pending.get(id);
    subscribers.add(setRow);
    return () => subscribers.delete(setRow);
  }, [id]);
  return row?.profile_id === id ? row : undefined;
}

export function cardStyle(colors) {
  const c = colors?.card;
  if (!c) return undefined;
  return {
    borderColor: c + "99",
    backgroundImage: "radial-gradient(ellipse at 98% 105%, " + c + "55, transparent 55%), linear-gradient(115deg," + c + "22, transparent 65%)",
    boxShadow: "inset 0 0 0 1px " + c + "44, 0 4px 22px " + c + "16",
  };
}

export function nickStyle(colors) {
  const color = colors?.nickname;
  if (!color) return undefined;
  const rgb = color.slice(1).match(/../g).map(hex => parseInt(hex, 16));
  const dark = rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 < 118;
  return dark ? { color, backgroundColor: "#ffffffed", paddingInline: 6, borderRadius: 6 }
    : { color, textShadow: "0 1px 3px #000" };
}

export const passBadges = {
  pass_compass: Compass,
  pass_mountain: Mountain,
  pass_tent: Tent,
  pass_feather: Feather,
  pass_bird: Bird,
  pass_anchor: Anchor,
  pass_fish: Fish,
  pass_shell: Shell,
  pass_sailboat: Sailboat,
  pass_sun: Sun,
  pass_telescope: Telescope,
  pass_orbit: Orbit,
  pass_rocket: Rocket,
  pass_eclipse: Eclipse,
  pass_satellite: Satellite,
  pass_castle: Castle,
  pass_shield: Shield,
  pass_sword: Sword,
  pass_crown: Crown,
};
export const badges = { gem: Gem, moon: Moon, flame: Flame, sparkles: Sparkles };

export function Nameplate({ colors, children }) {
  const Badge = ({...badges, ...passBadges, snowflake: Snowflake, pine: TreePine})[colors?.badge];
  const tint = colors?.card;
  if (!colors?.verified && !Badge && !tint && !colors?.nickname) return children;
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-middle"
      style={tint ? { ...cardStyle(colors), backgroundColor: "#08090c", borderWidth: 1, borderRadius: 10, padding: "3px 8px" } : undefined}>
      <span className="truncate" style={nickStyle(colors)}>{children}</span>
      {colors?.verified && <VerifiedMark />}
      {Badge && <Badge aria-hidden="true" size={16} className="shrink-0" style={{ color: tint ? "color-mix(in srgb, " + tint + " 65%, white)" : "#a5eaff" }} />}
    </span>
  );
}

export function ChatName({ id, children }) {
  const colors = useColors(id);
  return <Nameplate colors={colors}>{children}</Nameplate>;
}

export function VerifiedMark() {
  return (
    <span role="img" aria-label="Verified Builder" title="Verified Builder"
      className="inline-flex h-[1em] w-[1em] min-h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#239af5] align-middle text-white">
      <Check size="75%" strokeWidth={4} aria-hidden="true" />
    </span>
  );
}

export function ProfileMark({ id }) {
  const identity = useColors(id);
  return identity?.verified ? <> <VerifiedMark /></> : null;
}
