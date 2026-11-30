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

      const cardStart = (card) => (
        card.getBoundingClientRect().left -
        track.getBoundingClientRect().left -
        track.clientLeft +
        track.scrollLeft
      );

      const visibleCards = () => {
        if (!cards[0]) return 1;
        const gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
        const cardWidth = cards[0].getBoundingClientRect().width || 1;
        return Math.max(1, Math.floor((track.clientWidth + gap) / (cardWidth + gap)));
      };

      const maxStartIndex = () => Math.max(0, cards.length - visibleCards());

      const currentIndex = () => {
        let bestIndex = 0;
        let bestDistance = Number.POSITIVE_INFINITY;
        cards.forEach((card, index) => {
          const distance = Math.abs(cardStart(card) - track.scrollLeft);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestIndex = index;
          }
        });
        return Math.min(bestIndex, maxStartIndex());
      };

      const goTo = (index) => {
        const maxIndex = maxStartIndex();
        const safeIndex = Math.max(0, Math.min(index, maxIndex));
        track.scrollTo({
          left: cardStart(cards[safeIndex]),
          behavior: reduceMotion ? "auto" : "smooth"
        });
      };

      const moveNext = () => {
        const current = currentIndex();
        goTo(current >= maxStartIndex() ? 0 : current + 1);
      };

      const movePrevious = () => {
        const current = currentIndex();
        goTo(current <= 0 ? maxStartIndex() : current - 1);
      };

      const stopAutoplay = () => {
        if (autoplayId !== null) {
          window.clearInterval(autoplayId);
          autoplayId = null;
        }
      };

      const updateCarousel = () => {
        const canSlide = maxStartIndex() > 0;
        previous.hidden = !canSlide;
        next.hidden = !canSlide;
        if (canSlide) startAutoplay();
        else stopAutoplay();
      };

      const startAutoplay = () => {
        stopAutoplay();
        if (reduceMotion || document.hidden || maxStartIndex() === 0) return;
        autoplayId = window.setInterval(moveNext, 5200);
      };

      previous.addEventListener("click", movePrevious);
      next.addEventListener("click", moveNext);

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
      window.addEventListener("resize", updateCarousel);

      updateCarousel();
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initRelatedCarousels, { once: true });
  } else {
    initRelatedCarousels();
  }
})();
