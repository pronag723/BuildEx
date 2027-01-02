
const PATTERNS = {
  tick: 12,
  confirm: [16, 40, 10],
};

export function haptic(kind = "tick") {
  if (typeof navigator === "undefined" || typeof document === "undefined") return;
  try {
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(PATTERNS[kind] ?? PATTERNS.tick);
      return;
    }
    const label = document.createElement("label");
    label.ariaHidden = "true";
    label.style.display = "none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    label.appendChild(input);
    document.head.appendChild(label);
    label.click();
    label.remove();
  } catch {
  }
}
