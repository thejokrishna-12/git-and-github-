/* Dashboard interaction hooks. Module navigation is handled by normal links. */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".module-card, .operation-card").forEach((card) => {
    card.setAttribute("tabindex", "0");
  });
});
