// Apply the saved theme before first paint (same "theme" key as the legacy PHP pages).
// Kept as a tiny external file (not inline) so the Content-Security-Policy can forbid inline scripts.
(function () {
  var t = null
  try {
    t = localStorage.getItem("theme")
  } catch (e) {}
  var dark = t === "dark" || (t !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches)
  if (dark) document.documentElement.classList.add("dark")
})()
