(() => {
  const root = document.querySelector("main");
  const splash = root.querySelector(".home");
  const measurements = { "--fit-0": { "op": "min", "args": ["100dvh", "650px"] }, "--fit-1": { "op": "clamp", "args": ["24px", "6vw", "36px"] }, "--fit-2": { "op": "clamp", "args": ["64px", "15vw", "88px"] }, "--fit-3": { "op": "clamp", "args": ["37px", "9.4cqw", "56px"] }, "--fit-4": { "op": "clamp", "args": ["58px", "14cqw", "90px"] }, "--fit-5": { "op": "clamp", "args": ["60px", "17cqw", "94px"] }, "--fit-6": { "op": "clamp", "args": ["14px", "4cqw", "22px"] }, "--fit-7": { "op": "max", "args": ["44px", "13cqw"] }, "--fit-8": { "op": "max", "args": ["10px", "2.65cqw"] }, "--fit-9": { "op": "max", "args": ["44px", "13cqw"] }, "--fit-10": { "op": "clamp", "args": ["19px", "5.5cqw", "33px"] }, "--fit-11": { "op": "clamp", "args": ["15px", "4.6cqw", "24px"] }, "--fit-12": { "op": "min", "args": ["7cqw", "4.4dvh"] }, "--fit-13": { "op": "min", "args": ["91%", "42dvh"] }, "--fit-14": { "op": "min", "args": ["3.8cqw", "2.2dvh"] }, "--fit-15": { "op": "min", "args": ["4cqw", "2.3dvh"] }, "--fit-16": { "op": "clamp", "args": ["25px", "7cqw", "42px"] }, "--fit-17": { "op": "clamp", "args": ["16px", "4.5cqw", "24px"] }, "--fit-18": { "op": "min", "args": ["4cqw", "2.1dvh"] }, "--fit-19": { "op": "min", "args": ["90%", "38dvh"] }, "--fit-20": { "op": "min", "args": ["3.3cqw", "1.72dvh"] }, "--fit-21": { "op": "min", "args": ["90%", "35dvh"] }, "--fit-22": { "op": "min", "args": ["3.5cqw", "1.9dvh"] }, "--fit-23": { "op": "min", "args": ["92%", "55dvh"] }, "--fit-24": { "op": "min", "args": ["4cqw", "2.45dvh"] } };
  function resizeLayout() {
    const height = window.innerHeight;
    const width = Math.min(root.clientWidth || window.innerWidth, height, 650);
    root.style.setProperty("--cqw", width / 100 + "px");
    Object.keys(measurements).forEach((key) => {
      const rule = measurements[key];
      const values = rule.args.map((value) => {
        const amount = parseFloat(value);
        if (value.endsWith("cqw") || value.endsWith("%")) return amount * width / 100;
        if (value.endsWith("dvh")) return amount * height / 100;
        if (value.endsWith("vw")) return amount * window.innerWidth / 100;
        return amount;
      });
      const size = rule.op === "min" ? Math.min.apply(Math, values) : rule.op === "max" ? Math.max.apply(Math, values) : Math.max(values[0], Math.min(values[1], values[2]));
      root.style.setProperty(key, size + "px");
    });
  }
  // Reserve room immediately, even if the host reports no menu geometry.
  if (window.xhs) {
    root.style.setProperty("--host-top-space", "96px");
    const sdk = window.xhs.miniTool;
    if (sdk && typeof sdk.getWindowInfo === "function") {
      Promise.resolve().then(() => sdk.getWindowInfo()).then(info => {
        if (!info) return;
        const menu = info.menuButtons || {};
        const buttons = menu.capsule && menu.capsule.bottom > 0
          ? [menu.capsule] : [menu.back, menu.me, menu.share];
        const bottoms = buttons.filter(button => button && Number.isFinite(button.bottom))
          .map(button => button.bottom);
        const safeTop = Number(info.safeArea && info.safeArea.top) || 0;
        const clearance = Math.max(96, Math.ceil(Math.max(safeTop, ...bottoms) + 12));
        root.style.setProperty("--host-top-space", clearance + "px");
        window.dispatchEvent(new Event("resize"));
      }).catch(() => {});
    }
  }
  resizeLayout();
  window.addEventListener("resize", resizeLayout);
  splash.onclick = (event) => {
    if (!event.target.matches("button")) return;
    splash.dataset.request = event.target.classList.contains("scores") ? "scores" : "map";
    event.target.textContent = "\u51C6\u5907\u4E2D\u2026";
  };
})();
