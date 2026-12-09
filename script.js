
/* =========================================
   AV SQUAD STUDIOS
   WEBSITE JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* =====================================
     1. WELCOME MESSAGE & VOICE
  ===================================== */

  const welcomeModal = document.getElementById("welcomeModal");
  const welcomeClose = document.getElementById("welcomeClose");
  const welcomeExplore = document.getElementById("welcomeExplore");
  const welcomePortal = document.getElementById("welcomePortal");
  const welcomeVoice = document.getElementById("welcomeVoice");
  const accountAccessButton = document.getElementById("accountAccess");

  let welcomeHasShown = false;

  function speakWelcome() {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      if (welcomeVoice) welcomeVoice.hidden = true;
      return;
    }

    window.speechSynthesis.cancel();

    const welcomeLine = new SpeechSynthesisUtterance("WELCOME TO AVSQUAD STUDIOS");
    welcomeLine.lang = "en-US";
    welcomeLine.rate = 0.88;
    welcomeLine.pitch = 0.92;
    welcomeLine.volume = 1;

    window.speechSynthesis.speak(welcomeLine);
  }

  function showWelcome() {
    if (!welcomeModal || welcomeHasShown) return;

    try {
      if (sessionStorage.getItem("avsquadWelcomeSeen") === "yes") return;
      sessionStorage.setItem("avsquadWelcomeSeen", "yes");
    } catch (error) {
      // Continue without session storage if the browser blocks it.
    }

    welcomeHasShown = true;
    welcomeModal.classList.add("active");
    welcomeModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("welcome-open");

    // Attempt the spoken greeting when the welcome panel appears.
    window.setTimeout(speakWelcome, 350);
  }

  function closeWelcome() {
    if (!welcomeModal) return;

    welcomeModal.classList.remove("active");
    welcomeModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("welcome-open");

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  if (welcomeClose) welcomeClose.addEventListener("click", closeWelcome);
  if (welcomeExplore) welcomeExplore.addEventListener("click", closeWelcome);
  if (welcomeVoice) welcomeVoice.addEventListener("click", speakWelcome);

  if (welcomeModal) {
    welcomeModal.addEventListener("click", event => {
      if (event.target === welcomeModal) closeWelcome();
    });
  }

  if (welcomePortal) {
    welcomePortal.addEventListener("click", () => {
      closeWelcome();
      window.setTimeout(() => {
        if (accountAccessButton) accountAccessButton.click();
      }, 250);
    });
  }


  /* =====================================
     2. INTRO ANIMATION
  ===================================== */

  const introScreen = document.getElementById("introScreen");
  const introSkip = document.getElementById("introSkip");

  function closeIntro() {
    if (!introScreen) return;

    introScreen.classList.add("intro-hidden");
    document.body.style.overflow = "";

    setTimeout(() => {
      introScreen.style.display = "none";
      setTimeout(showWelcome, 450);
    }, 1100);
  }

  if (introScreen) {
    document.body.style.overflow = "hidden";

    const introTimer = setTimeout(closeIntro, 5500);

    if (introSkip) {
      introSkip.addEventListener("click", () => {
        clearTimeout(introTimer);
        closeIntro();
      });
    }
  } else {
    setTimeout(showWelcome, 3500);
  }


  /* =====================================
     3. HEADER SCROLL EFFECT
  ===================================== */

  const siteHeader = document.getElementById("siteHeader");

  function updateHeader() {
    if (!siteHeader) return;

    siteHeader.classList.toggle("scrolled", window.scrollY > 40);
  }

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();


  /* =====================================
     3. MOBILE NAVIGATION
  ===================================== */

  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  const navItems = document.querySelectorAll(".nav-link");

  function closeMenu() {
    if (!navLinks || !menuToggle) return;

    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");

    const icon = menuToggle.querySelector("i");

    if (icon) {
      icon.classList.remove("fa-xmark");
      icon.classList.add("fa-bars");
    }
  }

  if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {

      const isOpen = navLinks.classList.toggle("open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
      );

      const icon = menuToggle.querySelector("i");

      if (icon) {
        icon.classList.toggle("fa-bars", !isOpen);
        icon.classList.toggle("fa-xmark", isOpen);
      }

    });

    navItems.forEach(link => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {

      if (
        navLinks.classList.contains("open") &&
        !navLinks.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }

    });

  }


  /* =====================================
     4. SCROLL REVEAL ANIMATIONS
  ===================================== */

  const revealElements = document.querySelectorAll(".reveal");

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (
    "IntersectionObserver" in window &&
    !prefersReducedMotion
  ) {

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }

        });

      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px"
      }
    );

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });

  } else {

    revealElements.forEach(element => {
      element.classList.add("visible");
    });

  }


  /* =====================================
     5. PORTFOLIO VIDEO MODAL
  ===================================== */

  const videoModal = document.getElementById("videoModal");
  const videoFrame = document.getElementById("videoFrame");
  const modalClose = document.getElementById("modalClose");

  const portfolioVideos = document.querySelectorAll(
    ".portfolio-video[data-video]"
  );

  function openVideo(videoId) {

    if (!videoModal || !videoFrame || !videoId) return;

    videoFrame.src =
      `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&modestbranding=1`;

    videoModal.classList.add("active");
    videoModal.setAttribute("aria-hidden", "false");

    document.body.classList.add("modal-open");

  }

  function closeVideo() {

    if (!videoModal || !videoFrame) return;

    videoModal.classList.remove("active");
    videoModal.setAttribute("aria-hidden", "true");

    document.body.classList.remove("modal-open");

    videoFrame.src = "";

  }

  portfolioVideos.forEach(video => {

    video.addEventListener("click", () => {
      openVideo(video.dataset.video);
    });

  });

  if (modalClose) {
    modalClose.addEventListener("click", closeVideo);
  }

  if (videoModal) {

    videoModal.addEventListener("click", event => {

      if (event.target === videoModal) {
        closeVideo();
      }

    });

  }


  /* =====================================
     6. KEYBOARD CONTROLS
  ===================================== */

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
      closeVideo();
      closeMenu();
      closeWelcome();
    }

  });


  /* =====================================
     7. GENRE BUBBLE ANIMATION
  ===================================== */

  const genreStage = document.getElementById("genreStage");
  const genreBubble = document.getElementById("genreBubble");
  const genreName = document.getElementById("genreName");

  const genres = [
    "Fantasy",
    "Romance",
    "Thriller",
    "Mystery",
    "Science Fiction",
    "Horror",
    "Adventure",
    "Historical Fiction",
    "Drama",
    "Comedy",
    "Paranormal",
    "Crime",
    "Literary Fiction",
    "Young Adult",
    "Children's Fiction",
    "Memoir",
    "Biography",
    "Dystopian",
    "Suspense",
    "Satire"
  ];

  let genreIndex = 0;
  let genreTimer = null;
  let genreIsVisible = false;

  function clearGenreTimer() {
    if (genreTimer) {
      clearTimeout(genreTimer);
      genreTimer = null;
    }
  }

  function showNextGenre() {

    if (!genreBubble || !genreName || !genreIsVisible) return;

    clearGenreTimer();

    // Completely hide the previous genre.
    genreBubble.classList.remove("pop");
    genreBubble.classList.add("bubble-exit");

    // Wait for the disappearance before showing another.
    genreTimer = setTimeout(() => {

      if (!genreIsVisible) return;

      genreName.textContent = genres[genreIndex];

      genreIndex = (genreIndex + 1) % genres.length;

      genreBubble.classList.remove("bubble-exit");

      // Restart the CSS entrance animation.
      void genreBubble.offsetWidth;

      genreBubble.classList.add("pop");

      // Display each genre for 1.2 seconds.
      genreTimer = setTimeout(() => {
        showNextGenre();
      }, 1200);

    }, 450);

  }

  function startGenreSequence() {

    if (!genreBubble || !genreStage || genreIsVisible) return;

    genreIsVisible = true;
    genreIndex = 0;

    showNextGenre();

  }

  function stopGenreSequence() {

    genreIsVisible = false;

    clearGenreTimer();

    if (genreBubble) {
      genreBubble.classList.remove("pop");
      genreBubble.classList.add("bubble-exit");
    }

  }

  if (genreStage && "IntersectionObserver" in window) {

    const genreObserver = new IntersectionObserver(
      entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {
            startGenreSequence();
          } else {
            stopGenreSequence();
          }

        });

      },
      {
        threshold: 0.3
      }
    );

    genreObserver.observe(genreStage);

  } else if (genreStage) {

    startGenreSequence();

  }


  /* =====================================
     8. PACKAGE SELECTION
  ===================================== */

  const packageLinks = document.querySelectorAll(
    ".package-link[data-package]"
  );

  const packageSelect = document.getElementById("package");

  packageLinks.forEach(link => {

    link.addEventListener("click", () => {

      const selectedPackage = link.dataset.package;

      if (!packageSelect) return;

      const matchingOption = Array.from(
        packageSelect.options
      ).find(option => option.textContent.includes(selectedPackage));

      if (matchingOption) {
        packageSelect.value = matchingOption.value;
      }

    });

  });


  /* =====================================
     9. CONTACT FORM
  ===================================== */

  const contactForm = document.getElementById("contactForm");

  if (contactForm) {

    contactForm.addEventListener("submit", event => {

      event.preventDefault();

      if (!contactForm.reportValidity()) return;

      const formData = new FormData(contactForm);

      const name = formData.get("name") || "";
      const email = formData.get("email") || "";
      const author = formData.get("author") || "";
      const book = formData.get("book") || "";
      const genre = formData.get("genre") || "";
      const selectedPackage = formData.get("package") || "";
      const budget = formData.get("budget") || "";
      const bookLink = formData.get("bookLink") || "";
      const message = formData.get("message") || "";

      const subject = `Website Enquiry - ${book || "New Enquiry"}`;

      const emailBody = `
NEW AV SQUAD STUDIOS ENQUIRY

Name: ${name}
Email: ${email}

Author / Publishing Name: ${author}
Book Title: ${book}
Genre: ${genre}

Interested Package: ${selectedPackage}
Estimated Budget: ${budget}

Book Link: ${bookLink}

MESSAGE:
${message}

------------------------------
Sent through the AV Squad Studios website.
      `.trim();

      const mailtoURL =
        "mailto:hello.avsquad@gmail.com,avsquad859@gmail.com" +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(emailBody);

      window.location.href = mailtoURL;

    });

  }


  /* =====================================
     10. CURRENT YEAR
  ===================================== */

  const currentYear = document.getElementById("currentYear");

  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }


  /* =====================================
     11. SMOOTH ANCHOR NAVIGATION
  ===================================== */

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {

    anchor.addEventListener("click", event => {

      const targetId = anchor.getAttribute("href");

      if (!targetId || targetId === "#") return;

      const target = document.querySelector(targetId);

      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start"
      });

    });

  });


  /* =====================================
     12. IMAGE FALLBACK
  ===================================== */

  document.querySelectorAll(".portfolio-video img").forEach(img => {

    img.addEventListener("error", () => {

      const videoButton = img.closest(".portfolio-video");
      const videoId = videoButton?.dataset.video;

      if (!videoId) return;

      if (img.src.includes("maxresdefault.jpg")) {

        img.src =
          `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`;

      }

    });

  });


  /* =====================================
     13. PAGE INITIALIZATION
  ===================================== */

  updateHeader();

  console.log("AV Squad Studios website initialized successfully.");

});
