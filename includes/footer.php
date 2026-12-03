
<script>
    // Theme toggle: flips between light and dark and remembers the choice.
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var root = document.documentElement;
            var current = root.getAttribute("data-theme")
                || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
            var next = current === "dark" ? "light" : "dark";

            root.setAttribute("data-theme", next);
            try { localStorage.setItem("theme", next); } catch (e) {}
        });
    });
</script>

</body>
</html>
