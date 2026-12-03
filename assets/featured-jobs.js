(() => {
  "use strict";
  const SUPABASE_URL = "https://atcitaqyraeqngcsaeun.supabase.co";
  const SUPABASE_KEY = "sb_publishable_cpLonCcSvdifHfBvdtlDWQ_cblbcgKY";
  const LIMIT = 6;

  // Shareable job lists: /jobs/?show=<name> (names in tools/job_collections.json → assets/job-lists.js)
  // or /jobs/?jobs=slug1,slug2. Those jobs go to the top of the board, every other job stays
  // below, and they are never shown as "Featured".
  const PINNED = (() => {
    const params = new URLSearchParams(window.location.search);
    const list = (window.OR_JOB_LISTS || {})[params.get("show") || ""];
    if (list) return list.jobs || [];
    return (params.get("jobs") || "").split(",").map((s) => s.trim()).filter(Boolean);
  })();

  function cardsBySlug() {
    return new Map(
      [...document.querySelectorAll("#opening-jobs-grid [data-opening-job][data-job-slug]")]
        .map((card) => [card.dataset.jobSlug, card])
        .filter(([slug]) => slug)
    );
  }

  function fallbackSlugs(cards) {
    const rows = [...cards.values()];
    return rows
      .sort((a, b) => Number(b.dataset.featured === "true") - Number(a.dataset.featured === "true")
        || String(b.dataset.date).localeCompare(String(a.dataset.date)))
      .slice(0, LIMIT)
      .map((card) => card.dataset.jobSlug);
  }

  function showFeatured(slugs, loadError) {
    const grid = document.getElementById("opening-jobs-grid");
    if (!grid) return;
    const cards = cardsBySlug();
    const chosen = [...new Set(slugs)].filter((slug) => cards.has(slug) && !PINNED.includes(slug)).slice(0, LIMIT);
    fallbackSlugs(new Map([...cards].filter(([slug]) => !PINNED.includes(slug)))).forEach((slug) => {
      if (chosen.length < LIMIT && !chosen.includes(slug)) chosen.push(slug);
    });
    if (!chosen.length) return;

    cards.forEach((card, slug) => {
      card.dataset.featured = String(chosen.includes(slug));
      card.classList.remove("opening-job-card--gold");
      card.querySelector(".opening-featured-label")?.remove();
    });
    chosen.forEach((slug) => {
      const card = cards.get(slug);
      card.classList.add("opening-job-card--gold");
      const link = card.querySelector(".opening-job-link");
      if (link && !link.querySelector(".opening-featured-label")) {
        const label = document.createElement("span");
        label.className = "opening-featured-label";
        label.textContent = loadError ? "Featured" : "Featured role";
        link.insertBefore(label, link.firstChild);
      }
    });
    const chosenCards = new Set(chosen.map((slug) => cards.get(slug)));
    const firstOtherCard = [...grid.children].find((child) => !chosenCards.has(child)) || null;
    chosen.forEach((slug) => grid.insertBefore(cards.get(slug), firstOtherCard));
    const pinned = PINNED.filter((slug) => cards.has(slug));
    pinned.slice().reverse().forEach((slug) => {
      const card = cards.get(slug);
      card.classList.add("opening-job-card--pinned");
      grid.insertBefore(card, grid.firstElementChild);
    });

    const featuredTab = document.querySelector('[data-opening-tab="featured"]');
    const featuredCount = featuredTab?.querySelector("span");
    if (featuredCount) featuredCount.textContent = String(chosen.length);
    document.querySelector("[data-opening-tab].is-active")?.click();
  }

  async function loadSelection() {
    const url = `${SUPABASE_URL}/rest/v1/jobs_featured?id=eq.current&select=slugs`;
    const response = await fetch(url, {
      headers: { apikey: SUPABASE_KEY },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Featured selection request failed (HTTP ${response.status})`);
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Featured selection response was invalid");
    return rows[0]?.slugs;
  }

  const cards = cardsBySlug();
  if (!cards.size) return;
  if (PINNED.some((slug) => cards.has(slug))) {
    // Land on the list, not the hero, when someone opens a shared job list.
    window.addEventListener("load", () => {
      const grid = document.getElementById("opening-jobs-grid");
      if (grid) window.scrollTo({ top: grid.getBoundingClientRect().top + window.pageYOffset - 260 });
    }, { once: true });
  }
  const fallback = fallbackSlugs(cards);
  showFeatured(fallback, false);
  loadSelection()
    .then((slugs) => {
      if (!Array.isArray(slugs) || slugs.length !== LIMIT) {
        throw new Error("No saved six-job selection was found");
      }
      showFeatured(slugs, false);
    })
    .catch((error) => {
      console.error("Could not load curated featured jobs:", error);
      showFeatured(fallback, true);
    });
})();
