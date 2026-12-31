// NH UI Glass Effect Tuner (Tuner.vue) controls, plus the
// unit each CSS var needs when written directly (e.g. blur values must be
// '<n>px', not a bare number). setup.js reapplies the saved values with it.
// Appbar/mini-player defaults match NH source exactly (rgba(--nh-bg-rgb, 0.45/0.4)
// blur(28px)) — a 2026-07-25 on-device tuning pass tried heavier values (0.73
// opacity, 48px blur) but that never actually landed as the real default; these
// `default` fields are also what the tuner's "reset" button restores, so they
// have to track theme.css's html block, not the abandoned experiment.
// Cinematic background blur/brightness/saturate/gradient values below ARE the
// deliberately re-tuned set (blur 12 vs NH's 55, brightness 1.08 vs 0.45,
// saturate 1.9 vs 1.35) — tuned for a phone viewport, kept as-is.
export const GLASS = [
  { group: 'Cinematic Background', prop: '--nh-cine-blur', label: 'Blur', default: 18, min: 0, max: 60, step: 1, unit: 'px' },
  { group: 'Cinematic Background', prop: '--nh-cine-brightness', label: 'Brightness', default: 0.94, min: 0, max: 1.5, step: 0.01, unit: '' },
  { group: 'Cinematic Background', prop: '--nh-cine-saturate', label: 'Saturate', default: 1.25, min: 0, max: 3, step: 0.05, unit: '' },
  { group: 'Cinematic Background', prop: '--nh-cine-grad-top', label: 'Gradient Top', default: 0.8, min: 0, max: 1, step: 0.01, unit: '' },
  { group: 'Cinematic Background', prop: '--nh-cine-grad-mid', label: 'Gradient Mid', default: 0.45, min: 0, max: 1, step: 0.01, unit: '' },
  { group: 'Cinematic Background', prop: '--nh-cine-grad-bottom', label: 'Gradient Bottom', default: 0.85, min: 0, max: 1, step: 0.01, unit: '' },
  // Home page's #nh-home-bg cinematic background (above) and the hero
  // carousel's own per-slide blurred cover background (.nh-slide-bg) are
  // separate elements with separate effects — this used to be hardcoded
  // (filter: blur(28px) brightness(0.5) saturate(1.4) in theme.css) with
  // no way to tune it at all.
  { group: 'Carousel Background', prop: '--nh-carousel-blur', label: 'Blur', default: 26, min: 0, max: 60, step: 1, unit: 'px' },
  { group: 'Carousel Background', prop: '--nh-carousel-brightness', label: 'Brightness', default: 0.92, min: 0, max: 1.5, step: 0.01, unit: '' },
  { group: 'Carousel Background', prop: '--nh-carousel-saturate', label: 'Saturate', default: 2.7, min: 0, max: 3, step: 0.05, unit: '' },
  { group: 'Appbar', prop: '--nh-appbar-opacity', label: 'Opacity', default: 0.32, min: 0, max: 1, step: 0.01, unit: '' },
  { group: 'Appbar', prop: '--nh-appbar-blur', label: 'Blur', default: 24, min: 0, max: 60, step: 1, unit: 'px' },
  { group: 'Drawer', prop: '--nh-drawer-opacity', label: 'Opacity', default: 0, min: 0, max: 1, step: 0.01, unit: '' },
  { group: 'Drawer', prop: '--nh-drawer-blur', label: 'Blur', default: 13, min: 0, max: 60, step: 1, unit: 'px' },
  { group: 'Mini Player', prop: '--nh-miniplayer-opacity', label: 'Opacity', default: 0.4, min: 0, max: 1, step: 0.01, unit: '' },
  { group: 'Mini Player', prop: '--nh-miniplayer-blur', label: 'Blur', default: 28, min: 0, max: 60, step: 1, unit: 'px' },
  // The Android home-screen widget is a RemoteViews layout running in the
  // launcher's process — it can't blur what's behind it (no API for that;
  // only some OEM launchers do it, as a launcher-level effect, not something
  // this app's widget content controls). Opacity is real and readable though:
  // NanoHiveMediaPlayerWidget.kt reads this same value straight out of
  // Capacitor's Preferences SharedPreferences file at update time and applies
  // it as the background alpha. --nh-widget-opacity has no CSS effect at all
  // (the widget isn't part of the WebView) — it rides along in this array
  // purely to reuse the existing tuner UI/save-slot/persistence machinery for
  // free. Tuner.vue's apply() special-cases this one prop to also push a
  // native refresh (AbsWidgetUpdater.refresh()) so the change shows up on the
  // home screen immediately instead of waiting for the next play/pause.
  { group: 'Home Screen Widget', prop: '--nh-widget-opacity', label: 'Opacity', default: 0.67, min: 0, max: 1, step: 0.01, unit: '' }
  // Library-switcher button (--nh-libbtn-opacity/--nh-libbtn-blur, defined in
  // theme.css) deliberately has NO tuner entry here for now — the
  // button doesn't visibly respond to either var yet (confirmed on-device: a
  // full 0-to-1 sweep of both produced no change), root cause not yet found.
  // No point exposing sliders that don't do anything. See NANOHIVE_STATUS.md's
  // "Known, real, still-unfixed gaps" for the full investigation so far. Once
  // that's actually fixed, re-add the two entries here (same shape as the
  // Appbar/Mini Player groups above) to bring the sliders back.
]

// The tuner's "This Panel" group (its own background/scrim/blur) isn't a
// CSS var driven off GLASS — it's local panel chrome — but setup.js needs its
// defaults too.
export const PANEL = { bgOpacity: 0.38, scrimOpacity: 0.42, blur: 18 }
