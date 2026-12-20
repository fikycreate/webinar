const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealObserver =
  "IntersectionObserver" in window && !reduceMotion
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px -2% 0px" }
      )
    : null;

function observeReveal(root = document) {
  root.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => {
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add("is-visible");
  });
}


const navbar = document.querySelector(".navbar");
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 12);
    ticking = false;
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

const navLinks = document.querySelectorAll('.nav-links a[href^="#"]:not(.btn)');
const navScroller = document.querySelector(".nav-links");
let navScrollRaf = 0;

function centerNavLink(link) {
  if (!navScroller || !link || window.innerWidth > 860) return;
  cancelAnimationFrame(navScrollRaf);
  navScrollRaf = requestAnimationFrame(() => {
    const targetLeft =
      link.offsetLeft - (navScroller.clientWidth - link.clientWidth) / 2;
    const maxLeft = Math.max(0, navScroller.scrollWidth - navScroller.clientWidth);
    navScroller.scrollLeft = Math.max(0, Math.min(targetLeft, maxLeft));
  });
}

if ("IntersectionObserver" in window && navLinks.length) {
  const sectionMap = new Map();
  navLinks.forEach((a) => {
    const sec = document.querySelector(a.getAttribute("href"));
    if (sec) sectionMap.set(sec, a);
  });
  let lastActive = null;
  const navObserver = new IntersectionObserver(
    (entries) => {
      let activeLink = null;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeLink = sectionMap.get(entry.target) || activeLink;
        }
      });
      if (!activeLink || activeLink === lastActive) return;
      lastActive = activeLink;
      navLinks.forEach((l) => l.classList.toggle("current", l === activeLink));
      centerNavLink(activeLink);
    },
    { rootMargin: "-40% 0px -50% 0px" }
  );
  sectionMap.forEach((_, sec) => navObserver.observe(sec));
}


const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
  btn.setAttribute("role", "tab");
  btn.setAttribute("aria-selected", btn.classList.contains("active"));

  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    tabButtons.forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    const panel = document.getElementById(`tab-${target}`);
    if (panel) {
      panel.classList.add("active");
      panel.classList.add("is-visible");
    }
  });
});
tabPanels.forEach((p) => p.setAttribute("role", "tabpanel"));


async function loadInfo() {
  const infoList = document.getElementById("info-list");
  if (!infoList) return;

  try {
    const res = await fetch("/api/info");
    if (!res.ok) return;
    const data = await res.json();
    if (!Array.isArray(data.items) || data.items.length === 0) return;

    infoList.innerHTML = data.items
      .map(
        (item, i) => `
          <article class="card" data-reveal style="--d:${i * 70}ms">
            <span class="pill">${escapeHtml(item.badge || "INFO")}</span>
            <h3>${escapeHtml(item.judul || "")}</h3>
            <p>${escapeHtml(item.isi || "")}</p>
          </article>
        `
      )
      .join("");
    observeReveal(infoList);
  } catch (_) {
    
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}


const form = document.getElementById("form-pendaftaran");
const btnSubmit = document.getElementById("btn-submit");
const statusBox = document.getElementById("form-status");
const telegramBox = document.getElementById("telegram-box");

function resetStatus() {
  statusBox.hidden = true;
  telegramBox.hidden = true;
  statusBox.className = "status-box";
  void statusBox.offsetWidth;
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    resetStatus();

    const fileInput = document.getElementById("bukti_follow");
    const file = fileInput?.files?.[0];
    if (!file) {
      showError("Harap unggah bukti screenshot follow Instagram HIMATI.");
      return;
    }

    btnSubmit.disabled = true;
    btnSubmit.classList.add("is-loading");
    btnSubmit.textContent = "Mengirim...";

    try {
      const formData = new FormData(form);
      const res = await fetch("/api/daftar", {
        method: "POST",
        body: formData,
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(result.message || "Pendaftaran gagal dikirim.");
      }

      statusBox.textContent = "Pendaftaran Anda berhasil tercatat.";
      statusBox.classList.add("status-success");
      statusBox.hidden = false;

      if (result.telegramUrl) {
        const tgLink = document.getElementById("telegram-link");
        if (tgLink) tgLink.href = result.telegramUrl;
      }

      telegramBox.hidden = false;
      telegramBox.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
      form.reset();
    } catch (err) {
      showError(err.message || "Terjadi kesalahan saat mengirim data.");
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.classList.remove("is-loading");
      btnSubmit.textContent = "Kirim Pendaftaran";
    }
  });
}

function showError(msg) {
  statusBox.textContent = msg;
  statusBox.classList.add("status-error");
  statusBox.hidden = false;
}

observeReveal();
loadInfo();
