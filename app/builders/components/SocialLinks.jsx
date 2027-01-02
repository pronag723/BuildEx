"use client";


import { Icon } from "../../../lib/icons";
import { readContactLinks } from "../../../lib/onboarding/contactLinks";
import { useT } from "../../../lib/i18n/LanguageProvider";

const LINK_PROPS = { target: "_blank", rel: "noopener noreferrer nofollow" };

export const PLATFORM_TINTS = {
  discord: "88 101 242",
  telegram: "42 171 238",
  youtube: "255 0 51",
  twitch: "145 70 255",
  tiktok: "var(--ink)",
  instagram: "225 48 108",
  x: "var(--ink)",
  other: "var(--accent-ink)",
};

export default function SocialLinks({
  contactLinks,
  className = "",
  variant = "buttons",
  title = null,
  onItemClick = null,
  selectedType = null,
  addTile = null,
}) {
  const links = readContactLinks(contactLinks);
  const t = useT();

  if (links.length === 0 && !addTile) return null;

  if (variant === "list") {
    return (
      <div className={className}>
        {title && <p className="mb-1.5 text-[13px] font-medium text-ink-3">{title}</p>}
        <ul>
          {links.map((link) => {
            const platform = t(`platforms.${link.type}.label`);
            const body = (
              <>
                <Icon name={link.icon} size={16} className="flex-shrink-0 text-ink-3" />
                <span className="flex-shrink-0 text-ink">{platform}</span>
                <span className="ml-auto min-w-0 truncate text-right text-ink-3">{link.text}</span>
                {link.href && <Icon name="external" size={13} className="flex-shrink-0 text-ink-3" />}
              </>
            );
            return (
              <li key={link.type}>
                {link.href ? (
                  <a href={link.href} {...LINK_PROPS} className="social-link-row" title={`${platform}: ${link.text}`}>
                    {body}
                  </a>
                ) : (
                  <span className="social-link-row select-text" title={`${platform}: ${link.text}`}>
                    {body}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <ul className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${className}`}>
      {links.map((link) => {
        const platform = t(`platforms.${link.type}.label`);
        const body = (
          <>
            <span className="social-tile-icon">
              <Icon name={link.icon} size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11px] leading-tight text-ink-3">{platform}</span>
              <span className="mt-0.5 block truncate text-[13px] font-semibold leading-tight text-ink">{link.text}</span>
            </span>
          </>
        );
        const props = {
          className: "social-tile",
          title: `${platform}: ${link.text}`,
          style: { "--tint": PLATFORM_TINTS[link.type] || PLATFORM_TINTS.other },
        };
        return (
          <li key={link.type} className="min-w-0 last:odd:col-span-2 sm:last:odd:col-span-1">
            {onItemClick ? (
              <button
                type="button"
                onClick={() => onItemClick(link)}
                aria-label={t("account.editor.links.edit", { platform })}
                className={`${props.className} w-full text-left ${
                  selectedType === link.type ? "ring-2 ring-accent" : ""
                }`}
                style={props.style}
              >
                {body}
              </button>
            ) : link.href ? (
              <a href={link.href} {...LINK_PROPS} {...props}>
                {body}
              </a>
            ) : (
              <span {...props} className={`${props.className} select-text`}>
                {body}
              </span>
            )}
          </li>
        );
      })}
      {addTile && <li className="min-w-0 last:odd:col-span-2 sm:last:odd:col-span-1">{addTile}</li>}
    </ul>
  );
}
