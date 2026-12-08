import { useEffect, useRef } from 'react';

/*
 * Generative "routing field" for the homepage hero.
 * A sparse topology of routers sits on a fine dot grid; links are orthogonal
 * (Manhattan) runs. Packets take shortest-hop routes between random routers,
 * leaving fading trails, flashing at each hop and rippling on delivery.
 * Colours come from CSS custom properties so the field follows the site theme.
 */

const smoothstep = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};

const readColors = (el) => {
    const cs = getComputedStyle(el);
    const get = (n, fb) => (cs.getPropertyValue(n).trim() || fb);
    return {
        ink: get('--cn-field-ink', '0, 35, 41'),
        accent: get('--cn-field-accent', '8, 151, 156'),
        dot: get('--cn-field-dot', '0, 35, 41'),
    };
};

// Seeded RNG so the composition is stable for a given size.
const mulberry32 = (seed) => () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const buildScene = (w, h) => {
    const mobile = w < 768;
    const S = mobile ? 18 : 22;
    const cols = Math.floor(w / S);
    const rows = Math.floor(h / S);
    const ox = w - cols * S + S / 2 - S / 2; // align grid to the right edge
    const oy = (h - (rows - 1) * S) / 2;
    const rand = mulberry32(cols * 131 + rows * 7 + 3);

    // Where the field is allowed to be strong (keeps the type area calm).
    const weight = mobile
        ? (x, y) => smoothstep(w * 0.5, w * 0.95, x) * smoothstep(0, 20, y) * smoothstep(h * 0.6, h * 0.4, y)
        : (x, y) => smoothstep(w * 0.3, w * 0.62, x) * smoothstep(0, 30, y) * smoothstep(0, 30, h - y);

    // Routers
    const hubCount = mobile ? 5 : Math.min(15, Math.max(9, Math.round(w / 100)));
    const minC = mobile ? Math.floor(cols * 0.62) : Math.floor(cols * 0.46);
    const hubs = [];
    let guard = 0;
    while (hubs.length < hubCount && guard++ < 4000) {
        const c = minC + 1 + Math.floor(rand() * (cols - minC - 2));
        const r = 1 + Math.floor(rand() * ((mobile ? Math.floor(rows * 0.45) : rows) - 2));
        const x = ox + c * S;
        const y = oy + r * S;
        const minD = (mobile ? 2 : 3) * S;
        if (hubs.every((p) => Math.abs(p.x - x) + Math.abs(p.y - y) >= minD
            && p.x !== x && p.y !== y)) {
            hubs.push({ x, y, flash: 0, core: hubs.length < 3 });
        }
    }

    // Links: minimum spanning tree (Manhattan metric) + a few redundant links.
    const md = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const edges = [];
    const inTree = new Set([0]);
    while (inTree.size < hubs.length) {
        let best = null;
        inTree.forEach((i) => {
            hubs.forEach((_, j) => {
                if (inTree.has(j)) return;
                const d = md(hubs[i], hubs[j]);
                if (!best || d < best.d) best = { i, j, d };
            });
        });
        if (!best) break;
        edges.push([best.i, best.j]);
        inTree.add(best.j);
    }
    const extra = Math.max(1, Math.round(hubs.length / 3));
    const candidates = [];
    hubs.forEach((a, i) => hubs.forEach((b, j) => {
        if (j <= i) return;
        if (edges.some(([p, q]) => (p === i && q === j) || (p === j && q === i))) return;
        candidates.push({ i, j, d: md(a, b) });
    }));
    candidates.sort((a, b) => a.d - b.d).slice(0, extra).forEach(({ i, j }) => edges.push([i, j]));

    const links = edges.map(([i, j]) => {
        const a = hubs[i];
        const b = hubs[j];
        const elbow = rand() < 0.5 ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
        return { i, j, pts: [a, elbow, b] };
    });

    const adj = hubs.map(() => []);
    links.forEach((l, k) => { adj[l.i].push({ to: l.j, k }); adj[l.j].push({ to: l.i, k }); });

    const dots = [];
    for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
            const x = ox + c * S;
            const y = oy + r * S;
            const wt = weight(x, y);
            if (wt > 0.02) dots.push({ x, y, wt });
        }
    }

    return { w, h, S, hubs, links, adj, dots, weight, mobile };
};

// BFS shortest-hop route, returned as a polyline plus the hub index at each vertex.
const route = (scene, src, dst) => {
    const prev = new Array(scene.hubs.length).fill(-1);
    const via = new Array(scene.hubs.length).fill(-1);
    const seen = new Set([src]);
    const q = [src];
    while (q.length) {
        const u = q.shift();
        if (u === dst) break;
        scene.adj[u].forEach(({ to, k }) => {
            if (!seen.has(to)) { seen.add(to); prev[to] = u; via[to] = k; q.push(to); }
        });
    }
    if (!seen.has(dst)) return null;
    const chain = [];
    for (let v = dst; v !== src; v = prev[v]) chain.unshift({ v, k: via[v], from: prev[v] });
    const pts = [{ x: scene.hubs[src].x, y: scene.hubs[src].y, hub: src }];
    chain.forEach(({ v, k, from }) => {
        const l = scene.links[k];
        const seq = l.i === from ? l.pts : [...l.pts].reverse();
        pts.push({ x: seq[1].x, y: seq[1].y, hub: -1 });
        pts.push({ x: seq[2].x, y: seq[2].y, hub: v });
    });
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
        cum.push(cum[i - 1] + Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y));
    }
    return { pts, cum, len: cum[cum.length - 1] };
};

const pointAt = (r, d) => {
    const { pts, cum } = r;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (d - cum[i - 1]) / seg));
    return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t, i };
};

const RoutingField = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const host = canvas.parentElement;
        const ctx = canvas.getContext('2d');
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let scene = null;
        let colors = readColors(host);
        let packets = [];
        let ripples = [];
        let raf = 0;
        let last = 0;
        let visible = true;
        let spawnTimer = 0;

        const spawn = (now, progress = 0) => {
            const n = scene.hubs.length;
            if (n < 2) return;
            const src = Math.floor(Math.random() * n);
            let dst = Math.floor(Math.random() * (n - 1));
            if (dst >= src) dst += 1;
            const r = route(scene, src, dst);
            if (!r || r.len < scene.S * 3) return;
            packets.push({
                r,
                d: r.len * progress,
                speed: (scene.mobile ? 46 : 58) * (0.8 + Math.random() * 0.45),
                trail: scene.S * (3 + Math.random() * 3),
                passed: 0,
                done: false,
            });
        };

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = host.clientWidth;
            const h = host.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            canvas.style.width = `${w}px`;
            canvas.style.height = `${h}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            scene = buildScene(w, h);
            packets = [];
            ripples = [];
            const initial = scene.mobile ? 2 : 7;
            for (let i = 0; i < initial; i++) spawn(0, Math.random() * 0.7);
            if (reduced) draw(0, 0);
        };

        const draw = (now, dt) => {
            const { w, h, hubs, links, dots, weight } = scene;
            ctx.clearRect(0, 0, w, h);
            const { ink, accent, dot } = colors;

            // Advance packets
            if (dt > 0) {
                packets.forEach((p) => {
                    p.d += p.speed * dt;
                    // Hop flashes
                    while (p.passed + 1 < p.r.pts.length && p.r.cum[p.passed + 1] <= p.d) {
                        p.passed += 1;
                        const v = p.r.pts[p.passed];
                        if (v.hub >= 0) {
                            hubs[v.hub].flash = 1;
                            if (p.passed === p.r.pts.length - 1) ripples.push({ x: v.x, y: v.y, t: 0 });
                        }
                    }
                    if (p.d - p.trail > p.r.len) p.done = true;
                });
                packets = packets.filter((p) => !p.done);
                hubs.forEach((hb) => { hb.flash = Math.max(0, hb.flash - dt * 1.6); });
                ripples.forEach((r) => { r.t += dt; });
                ripples = ripples.filter((r) => r.t < 1.4);

                spawnTimer -= dt;
                const target = scene.mobile ? 2 : 9;
                if (spawnTimer <= 0 && packets.length < target) {
                    spawn(now);
                    spawnTimer = 0.35 + Math.random() * 0.9;
                }
            }

            const heads = packets.map((p) => {
                const pt = pointAt(p.r, Math.min(p.d, p.r.len));
                return { x: pt.x, y: pt.y, live: p.d <= p.r.len };
            });

            // Dot grid, lifted near packets
            ctx.fillStyle = `rgb(${dot})`;
            for (let i = 0; i < dots.length; i++) {
                const d0 = dots[i];
                let lift = 0;
                for (let k = 0; k < heads.length; k++) {
                    if (!heads[k].live) continue;
                    const dd = Math.abs(heads[k].x - d0.x) + Math.abs(heads[k].y - d0.y);
                    if (dd < 90) lift = Math.max(lift, 1 - dd / 90);
                }
                ctx.globalAlpha = d0.wt * (0.26 + lift * 0.6);
                const s = 1.3 + lift * 0.9;
                ctx.fillRect(d0.x - s / 2, d0.y - s / 2, s, s);
            }

            // Links
            ctx.lineWidth = 1;
            ctx.strokeStyle = `rgb(${ink})`;
            links.forEach((l) => {
                const [a, m, b] = l.pts;
                ctx.globalAlpha = 0.24 * Math.min(weight(a.x, a.y), weight(b.x, b.y)) + 0.03;
                ctx.beginPath();
                ctx.moveTo(a.x + 0.5, a.y + 0.5);
                ctx.lineTo(m.x + 0.5, m.y + 0.5);
                ctx.lineTo(b.x + 0.5, b.y + 0.5);
                ctx.stroke();
            });

            // Trails
            ctx.lineCap = 'butt';
            packets.forEach((p, idx) => {
                const head = Math.min(p.d, p.r.len);
                const tail = Math.max(0, p.d - p.trail);
                if (head <= tail) return;
                const steps = 18;
                ctx.strokeStyle = `rgb(${accent})`;
                ctx.lineWidth = 1.8;
                let prev = pointAt(p.r, tail);
                for (let s = 1; s <= steps; s++) {
                    const d = tail + ((head - tail) * s) / steps;
                    const pt = pointAt(p.r, d);
                    const k = s / steps;
                    ctx.globalAlpha = k * k * 0.9 * Math.max(0.15, weight(pt.x, pt.y));
                    ctx.beginPath();
                    ctx.moveTo(prev.x + 0.5, prev.y + 0.5);
                    // keep corners crisp
                    if (pt.i !== prev.i) {
                        const c = p.r.pts[prev.i];
                        ctx.lineTo(c.x + 0.5, c.y + 0.5);
                    }
                    ctx.lineTo(pt.x + 0.5, pt.y + 0.5);
                    ctx.stroke();
                    prev = pt;
                }
                const hd = heads[idx];
                if (hd.live) {
                    ctx.globalAlpha = Math.max(0.3, weight(hd.x, hd.y));
                    ctx.fillStyle = `rgb(${accent})`;
                    ctx.fillRect(hd.x - 2.5, hd.y - 2.5, 5, 5);
                }
            });

            // Delivery ripples
            ripples.forEach((r) => {
                const k = r.t / 1.4;
                const ease = 1 - Math.pow(1 - k, 3);
                ctx.globalAlpha = (1 - k) * (1 - k) * 0.45 * Math.max(0.2, weight(r.x, r.y));
                ctx.strokeStyle = `rgb(${accent})`;
                ctx.lineWidth = 1;
                const rad = 4 + ease * 20;
                ctx.strokeRect(r.x - rad + 0.5, r.y - rad + 0.5, rad * 2, rad * 2);
            });

            // Routers (core routers drawn larger and filled)
            hubs.forEach((hb) => {
                const wt = Math.max(0.25, weight(hb.x, hb.y));
                const f = hb.flash;
                const col = f > 0.02 ? `rgb(${accent})` : `rgb(${ink})`;
                const r = hb.core ? 6 : 4;
                ctx.globalAlpha = wt;
                ctx.fillStyle = getBg();
                ctx.fillRect(hb.x - r, hb.y - r, r * 2 + 1, r * 2 + 1);
                ctx.globalAlpha = wt * (0.7 + 0.3 * f);
                ctx.strokeStyle = col;
                ctx.lineWidth = 1;
                ctx.strokeRect(hb.x - r + 0.5, hb.y - r + 0.5, r * 2, r * 2);
                ctx.fillStyle = col;
                if (hb.core) ctx.fillRect(hb.x - 2, hb.y - 2, 5, 5);
                else ctx.fillRect(hb.x - 0.5, hb.y - 0.5, 2, 2);
                if (f > 0.02) {
                    ctx.globalAlpha = wt * f * 0.5;
                    ctx.strokeStyle = `rgb(${accent})`;
                    ctx.strokeRect(hb.x - r - 3.5, hb.y - r - 3.5, r * 2 + 8, r * 2 + 8);
                }
            });
            ctx.globalAlpha = 1;
        };

        let bgCache = null;
        const getBg = () => {
            if (!bgCache) bgCache = getComputedStyle(host).getPropertyValue('--cn-hero-bg').trim() || '#fff';
            return bgCache;
        };

        const loop = (now) => {
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
            last = now;
            if (visible && !document.hidden) draw(now, dt);
            else last = 0;
            raf = requestAnimationFrame(loop);
        };

        resize();
        const ro = new ResizeObserver(() => { resize(); });
        ro.observe(host);
        const mo = new MutationObserver(() => {
            colors = readColors(host);
            bgCache = null;
            if (reduced) draw(0, 0);
        });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        io.observe(host);
        if (!reduced) raf = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            mo.disconnect();
            io.disconnect();
        };
    }, []);

    return <canvas ref={canvasRef} className="cn-hero-field" aria-hidden="true" />;
};

export default RoutingField;
