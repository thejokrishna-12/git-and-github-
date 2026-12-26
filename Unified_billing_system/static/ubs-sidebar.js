document.addEventListener("DOMContentLoaded", function () {
  const sidebar = document.getElementById("ubsSidebar");
  const collapse = document.getElementById("ubsCollapseBtn");
  if (!sidebar) return;

  const mobile = window.matchMedia("(max-width: 760px)");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "ubs-mobile-toggle";
  toggle.setAttribute("aria-label", "Open navigation");
  toggle.title = "Open navigation";
  toggle.textContent = "☰";
  document.body.appendChild(toggle);

  function closeMobile() {
    sidebar.classList.remove("ubs-mobile-open");
    toggle.setAttribute("aria-label", "Open navigation");
    toggle.title = "Open navigation";
    toggle.textContent = "☰";
  }
  toggle.addEventListener("click", function () {
    sidebar.classList.toggle("ubs-mobile-open");
    const opened = sidebar.classList.contains("ubs-mobile-open");
    toggle.setAttribute("aria-label", opened ? "Close navigation" : "Open navigation");
    toggle.title = opened ? "Close navigation" : "Open navigation";
    toggle.textContent = opened ? "×" : "☰";
  });

  function setCollapsed(collapsed) {
    sidebar.classList.toggle("ubs-collapsed", collapsed);
    collapse?.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    if (collapse) collapse.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
    try { localStorage.setItem("ubsSidebarCollapsed", collapsed); } catch (e) {}
  }
  // Keep the same state when moving between pages.
  try { setCollapsed(localStorage.getItem("ubsSidebarCollapsed") === "true"); } catch (e) {}

  collapse?.addEventListener("click", function () {
    if (mobile.matches) {
      closeMobile();
      return;
    }
    setCollapsed(!sidebar.classList.contains("ubs-collapsed"));
  });

  sidebar.querySelectorAll(".ubs-nav-trigger").forEach(function (button) {
    button.addEventListener("click", function () {
      if (sidebar.classList.contains("ubs-collapsed") && !mobile.matches) {
        setCollapsed(false);
      }
      const group = button.closest(".ubs-nav-group");
      group.classList.toggle("ubs-open");
      button.setAttribute("aria-expanded", group.classList.contains("ubs-open") ? "true" : "false");
    });
  });

  const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
  sidebar.querySelectorAll("a[href]").forEach(function (link) {
    const linkPath = new URL(link.href, window.location.origin).pathname.replace(/\/+$/, "") || "/";
    if (linkPath === currentPath || (currentPath === "/" && linkPath.endsWith("/dashboard.html"))) {
      link.classList.add("ubs-active");
      const group = link.closest(".ubs-nav-group");
      if (group) {
        group.classList.add("ubs-open");
        group.querySelector(".ubs-nav-trigger")?.setAttribute("aria-expanded", "true");
      }
    }
    link.addEventListener("click", closeMobile);
  });

  window.addEventListener("resize", function () {
    if (!mobile.matches) closeMobile();
  });
});
