(() => {
  const music = document.getElementById("gameMusic");
  const assetBase = document.currentScript.src;
  const levels = { jump: 0.43, land: 0.28, slide: 0.32, roll: 0.32, coin: 0.27, win: 0.58, fail: 0.55 };
  const effects = new Map(Object.entries(levels).map(([name, volume]) => {
    const sample = document.createElement("audio");
    sample.src = new URL("sfx/" + name + ".wav", assetBase).href;
    sample.preload = "none";
    sample.volume = volume;
    document.body.appendChild(sample);
    return [name, { sample, priming: false }];
  }));
  let runEnded = false;
  let unlocked = false;
  function startMusic() {
    if (!runEnded && music.paused) music.play().catch(() => {});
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
        sample.muted = false;
      };
      sample.play().then(finish, finish);
    });
  }
  window.stopRunMusic = () => {
    runEnded = true;
    music.pause();
  };

  window.restartRunMusic = () => {
    runEnded = false;
    music.load();
    startMusic();
  };

  window.playGameEffect = (name) => {
    const effect = effects.get(name);
    if (!effect) return;
    effect.priming = false;
    effect.sample.muted = false;
    effect.sample.currentTime = 0;
    effect.sample.play().catch(() => {
    });
  };
  music.volume = 0.48;
  ["pointerup", "touchend", "click", "keydown"].forEach((type) => {
    document.addEventListener(type, enableAudio, true);
  });
  startMusic();
})();
