/* An Laundry — related-post carousel */
(() => {
  const initRelatedCarousels = () => {
    document.querySelectorAll("[data-related-carousel]").forEach((section) => {
      const track = section.querySelector("[data-related-track]");
      const cards = track ? Array.from(track.querySelectorAll(".related-card")) : [];
      const previous = section.querySelector("[data-related-prev]");
      const next = section.querySelector("[data-related-next]");

      if (!track || cards.length < 2 || !previous || !next) return;

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let autoplayId = null;

      const currentIndex = () => {
        let bestIndex = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        cards.forEach((card, index) => {
          const distance = Math.abs(card.offsetLeft - track.scrollLeft);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestIndex = index;
          }
        });
        return bestIndex;
      };

      const goTo = (index) => {
        const safeIndex = (index + cards.length) % cards.length;
        track.scrollTo({
          left: cards[safeIndex].offsetLeft,
          behavior: reduceMotion ? "auto" : "smooth"
        });
      };

      const moveNext = () => goTo(currentIndex() + 1);
      const movePrevious = () => goTo(currentIndex() - 1);

      const stopAutoplay = () => {
        if (autoplayId !== null) {
          window.clearInterval(autoplayId);
          autoplayId = null;
        }
      };

      const startAutoplay = () => {
        stopAutoplay();
        if (reduceMotion || document.hidden) return;
        autoplayId = window.setInterval(moveNext, 5200);
      };

      previous.addEventListener("click", () => {
        movePrevious();
        startAutoplay();
      });
      next.addEventListener("click", () => {
        moveNext();
        startAutoplay();
      });

      section.addEventListener("mouseenter", stopAutoplay);
      section.addEventListener("mouseleave", startAutoplay);
      section.addEventListener("focusin", stopAutoplay);
      section.addEventListener("focusout", (event) => {
        if (!section.contains(event.relatedTarget)) startAutoplay();
      });
      track.addEventListener("touchstart", stopAutoplay, { passive: true });
      track.addEventListener("touchend", startAutoplay, { passive: true });
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopAutoplay();
        else startAutoplay();
      });

      startAutoplay();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initRelatedCarousels, { once: true });
  } else {
    initRelatedCarousels();
  }
})();
