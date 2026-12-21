import { GlassButton } from "../../../lib/ui/GlassAction";
import { Icon } from "../../../lib/icons";
import { useT } from "../../../lib/i18n/LanguageProvider";
export default function Composer({
  draft,
  flight,
  sending,
  canWrite,
  submit,
  taRef,
  ...props
}) {
  const t = useT();
  return (
    <div className="chat-capsule">
      <textarea
        ref={taRef}
        value={draft}
        disabled={!canWrite}
        rows={1}
        {...props}
      />
      <GlassButton
        type="button"
        onClick={submit}
        disabled={!draft.trim() || sending || !canWrite}
        className="btn chat-flight h-11 w-11 flex-shrink-0 p-0 text-white"
        aria-label={t("chat.sendMessage")}
        aria-busy={sending}
      >
        <span
          key={flight}
          aria-hidden="true"
          className={flight ? "plane flying" : "plane"}
        >
          <Icon name="send" size={19} />
        </span>
      </GlassButton>
    </div>
  );
}
