(() => {
    'use strict';
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    root.classList.add('js');

    /* ---------- Theme ---------- */
    const themeBtn = $('theme-toggle');
    const systemDark = matchMedia('(prefers-color-scheme: dark)');

    const savedTheme = () => {
        try { return localStorage.getItem('theme'); } catch { return null; }
    };

    function applyTheme(theme) {
        const next = theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = theme;
        themeBtn.querySelector('span').textContent = next === 'dark' ? 'Dark' : 'Light';
        themeBtn.setAttribute('aria-label', `${next === 'dark' ? 'Dark' : 'Light'} theme`);
        document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#12151c' : '#fafaf7';
    }

    themeBtn.addEventListener('click', () => {
        const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem('theme', theme); } catch { /* private mode */ }
        applyTheme(theme);
    });
    // Follow the system until the visitor picks a theme.
    systemDark.addEventListener('change', e => {
        if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light');
    });
    applyTheme(root.dataset.theme);

    /* ---------- Mobile menu ---------- */
    const menuBtn = $('menu-toggle');
    const nav = $('nav');

    function setMenu(open) {
        nav.classList.toggle('open', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.textContent = open ? 'Close' : 'Menu';
    }
    menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', e => { if (!e.target.closest('.site-head')) setMenu(false); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });

    /* ---------- Current section in the nav ---------- */
    const links = [...nav.querySelectorAll('a')];
    const spy = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
        const link = links.find(a => a.hash === `#${target.id}`);
        if (isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
    }), { rootMargin: '-40% 0px -59% 0px' });
    links.forEach(a => spy.observe(document.querySelector(a.hash)));

    /* ---------- Pythagoras, Euclid I.47 ----------
       The corner slides on a semicircle, so the angle there is always 90 degrees.
       The long side is 200 units, labelled as 10, so its square is always 100. */
    const svg = $('theorem');
    const handle = $('handle');
    const R = 100;
    const MIN = 25, MAX = 155;
    let angle = 118;

    const points = list => list.map(p => p.map(n => n.toFixed(2)).join()).join(' ');
    const centre = list => [0, 1].map(i => list.reduce((sum, p) => sum + p[i], 0) / list.length);

    // Square on the edge p to q, on its left-hand side as drawn on screen.
    function square(p, q) {
        const dx = q[0] - p[0], dy = q[1] - p[1];
        return [p, q, [q[0] + dy, q[1] - dx], [p[0] + dy, p[1] - dx]];
    }

    function draw() {
        const t = angle * Math.PI / 180;
        const B = [0, 0], C = [2 * R, 0];
        const A = [R + R * Math.cos(t), -R * Math.sin(t)];
        const shapes = { a: square(B, A), b: square(A, C), c: square(C, B) };
        for (const [key, shape] of Object.entries(shapes)) {
            $(`sq-${key}`).setAttribute('points', points(shape));
        }
        $('tri').setAttribute('points', points([A, B, C]));
        handle.setAttribute('transform', `translate(${A[0]} ${A[1]})`);

        // Round one area and subtract, so the printed sum is always exact.
        const red = Math.round((A[0] ** 2 + A[1] ** 2) / 400);
        const blue = 100 - red;
        [['t-a', shapes.a, red], ['t-b', shapes.b, blue]].forEach(([id, shape, area]) => {
            const [x, y] = centre(shape);
            $(id).setAttribute('x', x);
            $(id).setAttribute('y', y);
            $(id).textContent = area;
        });
        $('sum').textContent = `${red} + ${blue} = 100`;
        handle.setAttribute('aria-valuenow', Math.round(180 - angle));
        handle.setAttribute('aria-valuetext', `Red ${red}, blue ${blue}, yellow 100`);
    }

    function setAngle(value) {
        angle = Math.min(MAX, Math.max(MIN, value));
        draw();
    }

    handle.addEventListener('pointerdown', e => {
        handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
        if (!handle.hasPointerCapture(e.pointerId)) return;
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        let deg = Math.atan2(-p.y, p.x - R) * 180 / Math.PI;
        if (deg < -90) deg += 360; // dragged below the base on the left
        setAngle(deg);
    });
    handle.addEventListener('keydown', e => {
        const step = { ArrowLeft: 3, ArrowDown: 3, ArrowRight: -3, ArrowUp: -3 }[e.key];
        if (step) setAngle(angle + step);
        else if (e.key === 'Home') setAngle(MAX);
        else if (e.key === 'End') setAngle(MIN);
        else return;
        e.preventDefault();
    });
    draw();

    /* ---------- Assessment stages: one regular polygon each ---------- */
    document.querySelectorAll('[data-sides]').forEach(el => {
        const n = Number(el.dataset.sides);
        const offset = n % 2 ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / n;
        const shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        shape.setAttribute('points', points(Array.from({ length: n }, (_, i) => {
            const a = offset + i * 2 * Math.PI / n;
            return [48 * Math.cos(a), 48 * Math.sin(a)];
        })));
        el.append(shape);
    });

    $('year').textContent = new Date().getFullYear();
})();
