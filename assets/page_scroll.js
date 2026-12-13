// keeps your spot on explore, plan and help. leaving one of them and coming back
// (course page, another tab, back button) puts the page back where you were
// instead of the top. saved per tab in sessionStorage, so a new tab starts at the top
(() => {
  // page -> something that's only on that page, so we know it's rendered before scrolling
  const PAGES = {
    "/explore": ".explore-main",
    "/plan": ".plan-main",
    "/help": ".help-accordion",
  };
  const path = () => location.pathname.replace(/\/$/, "") || "/";
  const tracked = () => path() in PAGES;
  const key = (p) => "scroll:" + p;

  const save = () => {
    if (tracked()) sessionStorage.setItem(key(path()), String(window.scrollY));
  };

  // save while scrolling, once per frame at most
  let queued = false;
  addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; save(); });
  }, { passive: true });

  // the router scrolls to the top when it changes pages, wait for the page to
  // render and get tall enough, then put the scroll back. tries for up to 2s
  const restore = () => {
    const p = path();
    if (!(p in PAGES)) return;
    const target = Number(sessionStorage.getItem(key(p)) || 0);
    if (!target) return;
    const start = Date.now();
    const tryIt = () => {
      if (path() !== p) return;
      const room = document.documentElement.scrollHeight - innerHeight;
      if (document.querySelector(PAGES[p]) && room >= target) {
        scrollTo(0, target);
        // the router can scroll to the top again right after, so set it once more
        setTimeout(() => path() === p && scrollTo(0, target), 120);
      } else if (Date.now() - start < 2000) {
        setTimeout(tryIt, 50);
      }
    };
    tryIt();
  };

  // reflex navigates with history.pushState/replaceState. save the spot right
  // before leaving, restore right after arriving on a different page
  for (const fn of ["pushState", "replaceState"]) {
    const orig = history[fn];
    history[fn] = function (...args) {
      const before = path();
      save();
      const result = orig.apply(this, args);
      if (path() !== before) restore();
      return result;
    };
  }

  // back/forward buttons
  addEventListener("popstate", restore);
})();
