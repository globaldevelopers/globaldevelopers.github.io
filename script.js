
    const navbar = document.getElementById("navbar");
    document.getElementById("currentYear").textContent = new Date().getFullYear();

    const themeToggle = document.getElementById("themeToggle");
    const themeToggleIcon = themeToggle.querySelector(".theme-toggle-icon");
    const themeToggleText = themeToggle.querySelector(".theme-toggle-text");

    const setCookie = (name, value, days) => {
        const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    };

    const getCookie = (name) => {
        return document.cookie
            .split("; ")
            .find((cookie) => cookie.startsWith(`${name}=`))
            ?.split("=")[1];
    };

        // Videos with data-theme-src load "<base>.webm/.mp4" in light theme and "<base>-dark.*" in dark theme.
        // If data-alpha-src is set and the browser plays VP9 with transparency (Chromium, Firefox), the
        // transparent "<alpha base>(-dark).webm" is used instead and the card frame is hidden.
        // Remove data-alpha-src from the <video> to roll back to the opaque videos.
        const supportsAlphaVideo = (() => {
            const ua = navigator.userAgent;
            const webKitOnly = /iPhone|iPad|iPod/.test(ua) || (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua));
            return !webKitOnly && document.createElement("video").canPlayType('video/webm; codecs="vp9"') !== "";
        })();

        const applyThemeMedia = (theme) => {
            document.querySelectorAll("video[data-theme-src]").forEach((video) => {
                if (video.dataset.activeTheme === theme) return;
                const alpha = supportsAlphaVideo && Boolean(video.dataset.alphaSrc);
                const base = (alpha ? video.dataset.alphaSrc : video.dataset.themeSrc) + (theme === "dark" ? "-dark" : "");
                const formats = alpha ? [["webm", "video/webm"]] : [["webm", "video/webm"], ["mp4", "video/mp4"]];
                const resume = video.dataset.activeTheme !== undefined && !video.paused;
                const time = video.currentTime;
                video.dataset.activeTheme = theme;
                video.classList.toggle("showreel-video--transparent", alpha);
                video.closest(".showreel")?.classList.toggle("showreel--transparent", alpha);
                video.poster = `${base}-poster.${alpha ? "webp" : "jpg"}`;
                video.replaceChildren(...formats.map(([ext, type]) =>
                    Object.assign(document.createElement("source"), { src: `${base}.${ext}`, type })));
                video.load();
                if (time > 0) video.addEventListener("loadedmetadata", () => { video.currentTime = time; }, { once: true });
                if (resume) video.play().catch(() => { });
            });
        };

            const applyTheme = (theme) => {
                const isDark = theme === "dark";

        document.body.setAttribute("data-theme", theme);
        applyThemeMedia(theme);
    themeToggle.setAttribute("aria-pressed", String(isDark));
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    themeToggleIcon.textContent = isDark ? "☾" : "☀";
    themeToggleText.textContent = isDark ? "Dark" : "Light";

    setCookie("innovara-theme", theme, 365);
        };

    const savedTheme = decodeURIComponent(getCookie("innovara-theme") || "");
    const preferredTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

    applyTheme(savedTheme || preferredTheme);

    // Showcase videos play only while visible, and never automatically for reduced-motion users.
    // Kept in this classic script so playback also works when the page is opened from file://.
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelectorAll(".showreel-video").forEach((video) => {
        video.muted = true;
        if (prefersReducedMotion) {
            video.controls = true;
            return;
        }
        const play = () => video.play().catch(() => { video.controls = true; });
        if (!("IntersectionObserver" in window)) {
            play();
            return;
        }
        new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) play();
            else video.pause();
        }, { threshold: 0.2 }).observe(video);
    });

        themeToggle.addEventListener("click", () => {
            const currentTheme = document.body.getAttribute("data-theme");
    applyTheme(currentTheme === "dark" ? "light" : "dark");
        });

        window.addEventListener("scroll", () => {
            if (window.scrollY > 50) {
        navbar.classList.add("shrink");
            } else {
        navbar.classList.remove("shrink");
            }
        });

    const animatedElements = document.querySelectorAll(".fade-up");

        const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
        }, {
        threshold: 0.15
        });

        animatedElements.forEach((element) => observer.observe(element));
