(() => {
    const rail = document.querySelector(".section-rail");
    if (!rail) return;

    const sections = [...rail.closest("article").querySelectorAll(".post-content :is(h1,h2,h3,h4,h5,h6)[id]")];
    if (sections.length < 2) return;

    const button = rail.querySelector("button");
    const panel = rail.querySelector(".section-rail-panel");
    const list = panel.querySelector("ol");
    const baseLevel = Math.min(...sections.map((heading) => Number(heading.tagName[1])));
    const items = sections.map((section) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const heading = section.cloneNode(true);
        heading.querySelectorAll("a.anchor").forEach((anchor) => anchor.remove());
        link.href = "#" + encodeURIComponent(section.id);
        const label = document.createElement("span");
        label.className = "section-rail-text";
        label.textContent = heading.textContent.trim();
        link.title = label.textContent;
        const mark = document.createElement("span");
        mark.className = "section-rail-mark";
        mark.setAttribute("aria-hidden", "true");
        item.append(link);
        list.append(item);
        const depth = Math.min(2, Number(section.tagName[1]) - baseLevel);
        item.style.setProperty("--rail-depth", depth);
        link.append(mark, label);
        return { link, mark };
    });
    rail.style.setProperty("--rail-hit-height", Math.max(44, 24 + Math.min(items.length, 18) * 9) + "px");
    rail.hidden = false;

    const floating = matchMedia("(min-width: 650px) and (min-height: 481px), (min-width: 650px) and (pointer: fine)");
    const desktop = matchMedia("(min-width: 77.5rem)");
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    function measureMarks() {
        if (!floating.matches) return;
        items.forEach(({ link, mark }, index) => {
            const centered = link.offsetTop + link.offsetHeight / 2;
            mark.style.setProperty("--rail-offset", (15 + index * 9 - centered) + "px");
        });
    }
    measureMarks();
    const observer = new ResizeObserver(measureMarks);
    observer.observe(list);
    let hovered = false;
    let leaveTimer;
    let pinned = false;
    let expanded = false;
    function render() {
        expanded = pinned || hovered;
        button.setAttribute("aria-expanded", String(expanded));
        panel.inert = !expanded;
        if (!expanded) list.scrollTop = 0;
    }
    function close(returnFocus = false) {
        if (returnFocus) button.focus({ preventScroll: true });
        clearTimeout(leaveTimer);
        hovered = pinned = false;
        render();
    }
    rail.addEventListener("pointerenter", (event) => {
        clearTimeout(leaveTimer);
        rail.removeAttribute("data-instant");
        if (desktop.matches && fine.matches && event.pointerType === "mouse") {
            hovered = true;
            render();
        }
    });
    rail.addEventListener("pointerleave", () => {
        if (!hovered) return;
        leaveTimer = setTimeout(() => {
            hovered = false;
            if (panel.contains(document.activeElement)) pinned = true;
            render();
        }, 75);
    });
    button.addEventListener("click", (event) => {
        rail.toggleAttribute("data-instant", event.detail === 0);
        if (pinned) close();
        else {
            pinned = true;
            render();
        }
    });
    const resizeRail = () => {
        close(panel.contains(document.activeElement));
        measureMarks();
    };
    floating.addEventListener("change", resizeRail);
    desktop.addEventListener("change", resizeRail);
    document.addEventListener("pointerdown", (event) => {
        if (expanded && !rail.contains(event.target)) close();
    });
    rail.addEventListener("focusout", (event) => {
        if (!rail.contains(event.relatedTarget)) {
            pinned = false;
            render();
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && expanded && !event.defaultPrevented) close(panel.contains(document.activeElement));
    });
    list.addEventListener("click", (event) => {
        const link = event.target.closest("a");
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const index = items.findIndex((item) => item.link === link);
        if (index < 0) return;
        const section = sections[index];
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        close();
    });

    let active = -1;
    let pending = false;
    function update() {
        pending = false;
        let current = -1;
        const top = Math.min(140, innerHeight * .25);
        sections.forEach((section, index) => {
            if (section.getBoundingClientRect().top <= top) current = index;
        });
        if (current === active) return;
        if (active >= 0) {
            items[active].link.removeAttribute("aria-current");
        }
        if (current >= 0) {
            items[current].link.setAttribute("aria-current", "location");
        }
        active = current;
    }
    function schedule() {
        if (!pending) {
            pending = true;
            requestAnimationFrame(update);
        }
    }
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    rail.closest("article").addEventListener("toggle", schedule, true);
    update();
})();
