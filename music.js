(() => {
  const button = document.getElementById("soundToggle");
  const music = document.getElementById("gameMusic");
  const assetBase = document.currentScript.src;
  const levels = { jump: 0.43, land: 0.28, slide: 0.32, roll: 0.32, coin: 0.27 };
  const effects = new Map(Object.entries(levels).map(([name, volume]) => {
    const sample = document.createElement("audio");
    sample.src = new URL("sfx/" + name + ".wav", assetBase).href;
    sample.preload = "auto";
    sample.volume = volume;
    document.body.appendChild(sample);
    return [name, { sample, priming: false }];
  }));
  let muted = false;
  let runEnded = false;
  let unlocked = false;
  function updateButton() {
    const playing = !music.paused && !muted;
    button.textContent = playing ? "\u9759\u97F3" : muted ? "\u5F00\u542F\u58F0\u97F3" : "\u64AD\u653E\u97F3\u4E50";
    if (runEnded && !muted) button.textContent = "音乐待开跑";
    button.setAttribute("aria-pressed", String(playing));
  }
  function startMusic() {
    if (muted || runEnded) return;
    music.play().then(updateButton, () => {
      updateButton();
      if (music.error) button.textContent = "\u91CD\u8BD5\u97F3\u4E50";
    });
  }
  function unlockSound(event) {
    if (event.target === button || muted) return;
    enableAudio();
  }
  function enableAudio() {
    startMusic();
    if (unlocked) return;
    unlocked = true;
    effects.forEach((effect) => {
      const { sample } = effect;
      sample.muted = true;
      effect.priming = true;
      const finish = () => {
        if (!effect.priming) return;
        effect.priming = false;
        sample.pause();
        sample.currentTime = 0;
        sample.muted = muted;
      };
      sample.play().then(finish, finish);
    });
  }
  window.stopRunMusic = () => {
    runEnded = true;
    music.pause();
    updateButton();
  };

  window.restartRunMusic = () => {
    runEnded = false;
    music.load();
    startMusic();
  };

  window.playGameEffect = (name) => {
    const effect = effects.get(name);
    if (muted || !effect) return;
    effect.priming = false;
    effect.sample.muted = false;
    effect.sample.currentTime = 0;
    effect.sample.play().catch(() => {
    });
  };
  music.volume = 0.48;
  music.addEventListener("playing", updateButton);
  music.addEventListener("pause", updateButton);
  music.addEventListener("error", () => {
    button.textContent = "\u91CD\u8BD5\u97F3\u4E50";
  });
  button.addEventListener("click", () => {
    if (music.error) music.load();
    muted = !muted && (runEnded || !music.paused);
    if (muted) {
      music.pause();
      effects.forEach((effect) => effect.sample.pause());
    } else enableAudio();
    updateButton();
  });
  ["pointerup", "touchend", "click", "keydown"].forEach((type) => {
    document.addEventListener(type, unlockSound, true);
  });
  startMusic();
})();
