// A local OpenStreetMap road layer keeps the city visible without a tile API key.
let tiles;
async function geometry() {
  const data = await (await fetch("/streets.json")).json();
  const result = {};
  for (let [kind, ways] of Object.entries(data)) {
    result[kind] = ways.map((pts) => {
      let a = Infinity,
        b = Infinity,
        c = -Infinity,
        d = -Infinity;
      const points = pts.map((pt) => {
        const { x, y } = L.CRS.EPSG3857.latLngToPoint(L.latLng(pt), 15);
        a = Math.min(x, a);
        b = Math.min(y, b);
        c = Math.max(x, c);
        d = Math.max(y, d);
        return [x, y];
      });
      return { a, b, c, d, points };
    });
  }
  return result;
}
export function drawMap(
  el,
  { areas, center, range, points, shopName, active, select, move, dark, gps },
) {
  let map = L.map(el, {
    minZoom: 10,
    maxZoom: 18,
    zoomControl: false,
    attributionControl: false,
    maxBounds: [
      [12.52, 79.62],
      [13.56, 80.72],
    ],
    scrollWheelZoom: true,
    touchZoom: true,
    bounceAtZoomLimits: false,
    wheelPxPerZoomLevel: 90,
  });
  // Leaflet consumes wheel, pinch and zoom buttons. Keep browser gestures
  // confined even at zoom limits and above overlays.
  const panel = el.closest(".mapPanel");
  const prevent = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  for (const type of ["wheel", "gesturestart", "gesturechange", "gestureend"]) {
    panel.addEventListener(type, prevent, { passive: false, capture: true });
  }
  panel.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length > 1) prevent(e);
    },
    { passive: false, capture: true },
  );
  const water = dark ? "#18343c" : "#c8e6ea",
    bg = dark ? "#261a20" : "#f2edeb";
  const street = L.gridLayer({ tileSize: 512 });
  tiles ??= geometry();
  street.createTile = (coord, done) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    let ctx = canvas.getContext("2d");
    const k = 2 ** (coord.z - 15),
      x0 = 512 * coord.x,
      y0 = 512 * coord.y;
    ctx.scale(2, 2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    tiles
      .then((features) => {
        for (let kind of [
          "coastline",
          "river",
          "tertiary",
          "secondary",
          "primary",
          "trunk",
          "motorway",
        ]) {
          if (coord.z < 12 && kind === "tertiary") continue;
          let major = ["primary", "trunk", "motorway"].includes(kind);
          let w =
            (major ? 3 : kind === "tertiary" ? 1 : 1.9) *
            Math.min(3, 2 ** ((coord.z - 13) / 2));
          let stream = kind === "river" || kind === "coastline";
          ctx.strokeStyle = stream
            ? water
            : dark
              ? major
                ? "#684450"
                : "#4d343e"
              : major
                ? "#fff"
                : "#fffdfa";
          ctx.lineWidth = stream ? Math.max(w * 4, 2) : w;
          ctx.beginPath();
          for (let { a, b, c, d, points } of features[kind] || []) {
            if (
              a * k > x0 + 522 ||
              (c * k < x0 - 10 && kind !== "coastline") ||
              b * k > y0 + 522 ||
              d * k < y0 - 10
            )
              continue;
            let last;
            for (let [x, y] of points) {
              let pos = [x * k - x0, y * k - y0];
              if (last) ctx.lineTo(...pos);
              else ctx.moveTo(...pos);
              last = pos;
            }
            if (kind === "coastline") {
              ctx.lineTo(1600, last[1]);
              ctx.lineTo(1600, points[0][1] * k - y0);
              ctx.closePath();
              ctx.fillStyle = water;
              ctx.fill();
              ctx.beginPath();
            }
          }
          ctx.stroke();
        }
        const scale =
          Number(
            getComputedStyle(document.documentElement).getPropertyValue(
              "--text-scale",
            ),
          ) || 1;
        ctx.font = `500 ${13 * scale}px "Instrument Sans",sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = dark ? "#c4abb5" : "#77676b";
        ctx.lineWidth = 3;
        ctx.strokeStyle = bg;
        let used = [];
        for (const [name, y, x] of areas.slice(
          0,
          coord.z < 12
            ? 48
            : coord.z === 12
              ? 240
              : coord.z === 13
                ? 410
                : 1100,
        )) {
          let p = L.CRS.EPSG3857.latLngToPoint(L.latLng([y, x]), coord.z);
          let u = p.x - x0,
            v = p.y - y0;
          if (
            u < -90 ||
            u > 602 ||
            v < -20 ||
            v > 532 ||
            used.some(
              ([a, b]) =>
                Math.abs(a - u) < 115 * scale && Math.abs(b - v) < 36 * scale,
            )
          )
            continue;
          used.push([u, v]);
          ctx.strokeText(name, u, v);
          ctx.fillText(name, u, v);
        }
        done(null, canvas);
      })
      .catch((e) => done(e, canvas));
    return canvas;
  };
  street.addTo(map);
  const streetDetail = L.tileLayer(
    "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    { maxZoom: 18, className: dark ? "invert" : "" },
  );
  L.control
    .layers(
      { Perkpath: street, "Street detail": streetDetail },
      {},
      { collapsed: false, position: "topleft" },
    )
    .addTo(map);
  L.control.zoom({ position: "topright" }).addTo(map);
  L.control
    .attribution({ prefix: false })
    .addAttribution(
      '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap contributors</a>',
    )
    .addTo(map);
  const colors = {
    dining: "#7a1230",
    health: "#1f5138",
    movies: "#4a1a5c",
    groceries: "#216658",
    fuel: "#624222",
    books: "#0c6a78",
    shopping: "#504799",
  };
  for (const r of [range * 0.33, range * 0.66, range])
    L.circle(center, {
      radius: r * 1000,
      color: dark ? "#e494aa" : "#8a1538",
      opacity: 0.28,
      weight: 1,
      dashArray: "4 5",
      fillOpacity: 0.018,
      interactive: false,
    }).addTo(map);
  if (gps) {
    L.marker(center, {
      title: "You are here",
      zIndexOffset: 2000,
      interactive: false,
      icon: L.divIcon({
        className: "gpsDot",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      }),
    })
      .addTo(map)
      .bindTooltip("You are here", {
        permanent: true,
        direction: "top",
        offset: [0, -12],
        className: "gpsLabel",
      });
  } else
    L.circleMarker(center, {
      radius: 9,
      weight: 4,
      color: "white",
      fillColor: "#8a1538",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindTooltip("Search centre");
  map.setView(
    active?.xy || center,
    active
      ? 15
      : gps && range <= 5
        ? range <= 1
          ? 15
          : 14
        : range > 10
          ? 10
          : range > 5
            ? 11
            : range > 3
              ? 13
              : range > 1
                ? 14
                : 14,
  );
  let layer = L.layerGroup().addTo(map);
  function plot() {
    el.dataset.zoom = String(map.getZoom());
    layer.clearLayers();
    let used = [];
    const here = gps ? map.latLngToContainerPoint(center) : null;
    const bounds = map.getBounds().pad(0.04);
    const visible = points.filter((p) => bounds.contains(p.xy));
    // Give each category a first pass before filling the remaining gaps.
    const placed = new Set();
    const groups = new Map();
    for (const p of visible) {
      if (!groups.has(p.group)) groups.set(p.group, []);
      groups.get(p.group).push(p);
    }
    const priority = [];
    if (active) priority.push(active);
    if (groups.has("fuel") && groups.size > 1)
      priority.push(...groups.get("fuel"));
    for (const group of groups.values()) priority.push(...group);
    for (const [index, p] of priority.concat(visible).entries()) {
      if (index < priority.length && placed.has(p.group)) continue;
      const pos = map.latLngToContainerPoint(p.xy);
      if (
        here &&
        p !== active &&
        Math.abs(pos.x - here.x) < 65 &&
        pos.y - here.y < 30 &&
        pos.y - here.y > -68
      )
        continue;
      if (used.some((a) => a.distanceTo(pos) < 43)) continue;
      placed.add(p.group);
      used.push(pos);
      const m = L.marker(p.xy, {
        title: shopName(p.name),
        alt: shopName(p.name),
        icon: L.divIcon({
          className: "spot" + (active === p ? " chosen" : ""),
          html:
            '<span style="background:' +
            colors[p.cat] +
            '">' +
            p.svg +
            "</span>",
          iconSize: [36, 36],
        }),
      }).addTo(layer);
      m.getElement().dataset.category = p.group;
      const label = document.createElement("span");
      label.textContent = shopName(p.name);
      m.bindTooltip(label);
      m.on("click", () => select(p));
      if (used.length >= 65) break;
    }
  }
  map.on("moveend", plot);
  plot();
  map.on("click", (e) => {
    if (
      e.latlng.lat > 12.68 &&
      e.latlng.lat < 13.36 &&
      e.latlng.lng > 79.84 &&
      e.latlng.lng < 80.38
    )
      move(e.latlng);
  });
  let observer = new ResizeObserver(() => map.invalidateSize());
  observer.observe(el);
  map.once("unload", () => {
    map.off("moveend", plot);
    observer.disconnect();
  });
  return map;
}
