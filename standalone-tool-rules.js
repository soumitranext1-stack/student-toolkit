"use strict";
/* Pure rules & registry for standalone user-uploaded HTML Studio tool slots.
 * Keeps slot metadata, path normalization, and availability classification
 * decoupled from DOM rendering so it can be unit-tested deterministically.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.StandaloneToolRules = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const STANDALONE_TOOL_SLOTS = Object.freeze([
    Object.freeze({
      id: "ai-bg-remover-png-studio",
      href: "./ai-bg-remover-png-studio.html",
      filename: "ai-bg-remover-png-studio.html",
      icon: "bgstudio",
      title: "AI BG Remover + PNG Studio",
      subtitle:
        "Remove background, cut circular frame centers & compress clean PNGs offline",
      stat: "tool_open",
      badge: "Offline Studio",
    }),
    Object.freeze({
      id: "webp-frame-studio",
      href: "./webp-frame-studio.html",
      filename: "webp-frame-studio.html",
      icon: "webpstudio",
      title: "Animated WebP Frame Studio",
      subtitle:
        "Convert short videos or PNG sequences into transparent looping .webp avatar frames",
      stat: "tool_open",
      badge: "Offline Studio",
    }),
  ]);

  function normalizeStandaloneHref(raw) {
    const cleaned = String(raw || "")
      .trim()
      .split(/[?#]/)[0]
      .replace(/^\/+/, "")
      .replace(/^\.\//, "");
    if (!cleaned || cleaned.includes("..")) return "";
    return "./" + cleaned;
  }

  function findStandaloneToolSlot(hrefOrId) {
    const raw = String(hrefOrId || "").trim();
    if (!raw) return null;
    const normalized = normalizeStandaloneHref(raw).toLowerCase();
    const rawLower = raw.toLowerCase();
    for (let i = 0; i < STANDALONE_TOOL_SLOTS.length; i++) {
      const slot = STANDALONE_TOOL_SLOTS[i];
      if (
        slot.id.toLowerCase() === rawLower ||
        slot.href.toLowerCase() === normalized ||
        slot.filename.toLowerCase() === rawLower
      ) {
        return slot;
      }
    }
    return null;
  }

  function isParentAppShellHtml(bodyText) {
    const html = String(bodyText || "");
    if (!html) return false;
    return (
      html.indexOf('id="toolsDrawer"') !== -1 &&
      html.indexOf('id="homeHubRoot"') !== -1
    );
  }

  function classifyStandaloneToolResponse(res) {
    if (!res || !res.ok) {
      return {
        state: "missing",
        reason: res && res.status === 404 ? "not_found" : "unavailable",
      };
    }
    const ct = String(res.contentType || "").toLowerCase();
    if (ct && ct.indexOf("html") === -1 && ct.indexOf("text/plain") === -1) {
      return { state: "missing", reason: "invalid_type" };
    }
    const body = String(res.bodyText || "");
    if (!body.trim()) {
      return { state: "missing", reason: "empty_file" };
    }
    if (isParentAppShellHtml(body)) {
      return { state: "missing", reason: "spa_fallback" };
    }
    return { state: "ready", reason: "ok" };
  }

  return {
    STANDALONE_TOOL_SLOTS,
    normalizeStandaloneHref,
    findStandaloneToolSlot,
    isParentAppShellHtml,
    classifyStandaloneToolResponse,
  };
});
