const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#navigation");
const mobileLayout = window.matchMedia("(max-width: 760px)");

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
}

function updateMenuLayout() {
  menuToggle.hidden = !mobileLayout.matches;
  document.querySelector(".site-header").classList.toggle("has-menu", mobileLayout.matches);
  closeMenu();
}

updateMenuLayout();
mobileLayout.addEventListener("change", updateMenuLayout);

menuToggle.addEventListener("click", () => {
  const willOpen = menuToggle.getAttribute("aria-expanded") === "false";
  menuToggle.setAttribute("aria-expanded", String(willOpen));
  navigation.classList.toggle("is-open", willOpen);
});

navigation.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement && mobileLayout.matches) {
    const destination = document.getElementById(event.target.hash.slice(1));
    if (destination) {
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if ("IntersectionObserver" in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("has-entered");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08 });

  document.querySelectorAll(".section-heading, .project-card, .project-compact, .timeline-item")
    .forEach((element) => observer.observe(element));
}

const skillConsole = document.querySelector("[data-skill-console]");
const skillControls = skillConsole.querySelector("[data-skill-controls]");
const skillPanels = [...skillConsole.querySelectorAll("[data-skill-panel]")];

function selectSkillDomain(domain, highlight = false) {
  for (const panel of skillPanels) {
    const isSelected = panel.dataset.skillPanel === domain;
    panel.hidden = !isSelected;
    panel.classList.toggle("is-highlighted", isSelected && highlight);
  }
}

const selectedDomain = skillControls.querySelector("input:checked").value;
selectSkillDomain(selectedDomain);
skillConsole.setAttribute("data-skill-ready", "");
skillControls.hidden = false;
skillControls.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.name === "skill-domain") {
    selectSkillDomain(event.target.value, true);
  }
});
