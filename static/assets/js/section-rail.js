(() => {
    const rail = document.querySelector(".section-rail");
    if (!rail) return;

    const sections = [...rail.closest("article").querySelectorAll(".post-content :is(h1,h2,h3,h4,h5,h6)[id]")];
    if (sections.length < 2) return;

    const button = rail.querySelector("button");
    const panel = rail.querySelector(".section-rail-panel");
    const list = panel.querySelector("ol");
    const track = rail.querySelector(".section-rail-marks");
    const baseLevel = Math.min(...sections.map((heading) => Number(heading.tagName[1])));
    const items = sections.map((section) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const heading = section.cloneNode(true);
        heading.querySelectorAll("a.anchor").forEach((anchor) => anchor.remove());
        link.href = "#" + encodeURIComponent(section.id);
        link.textContent = heading.textContent.trim();
        item.append(link);
        list.append(item);
        const mark = document.createElement("span");
        const depth = Math.min(2, Number(section.tagName[1]) - baseLevel);
        item.style.setProperty("--rail-depth", depth);
        mark.style.setProperty("--rail-depth", depth);
        track.append(mark);
        return { link, mark };
    });
    rail.hidden = false;

    const desktop = matchMedia("(min-width: 75rem)");
    let hovered = false;
    let pinned = false;
    let expanded = false;
    function render() {
        expanded = pinned || hovered;
        button.setAttribute("aria-expanded", String(expanded));
        panel.inert = !expanded;
    }
    function close(returnFocus = false) {
        if (returnFocus) button.focus({ preventScroll: true });
        hovered = pinned = false;
        render();
    }
    rail.addEventListener("pointerenter", (event) => {
        if (desktop.matches && event.pointerType === "mouse") {
            hovered = true;
            render();
        }
    });
    rail.addEventListener("pointerleave", () => {
        hovered = false;
        if (panel.contains(document.activeElement)) pinned = true;
        render();
    });
    button.addEventListener("click", () => {
        if (pinned) close();
        else {
            pinned = true;
            render();
        }
    });
    desktop.addEventListener("change", () => close(panel.contains(document.activeElement)));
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
            items[active].mark.classList.remove("is-current");
        }
        if (current >= 0) {
            items[current].link.setAttribute("aria-current", "location");
            items[current].mark.classList.add("is-current");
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
