const lengths = [600, 800, 600, 800, 600, 800, 800, 800, 800, 800, 1000, 1200];
const names = ["阳光厨房", "厨房夹突袭", "小鸭水道", "漩涡激流", "草莓蛋糕道", "糖杖迷阵", "紫门加速", "震动甜品桥", "穿越记忆雾", "横扫龙卷风", "风雾换场", "极速风暴试炼"];
const places = ["\u9633\u5149\u53A8\u623F", "\u6C34\u6C60\u5192\u9669", "\u751C\u54C1\u4E50\u56ED"];
const lessons = [
  ["\u8DF3\u8FC7\u64C0\u9762\u6756", "\u6ED1\u94F2\u8EB2\u5200", "\u7FFB\u6EDA\u649E\u5F00\u9E21\u86CB"],
  ["\u7ED5\u5F00\u5C0F\u9EC4\u9E2D\u548C\u6C34\u67F1", "\u6ED1\u94F2\u94BB\u9EC4\u74DC\u5708", "\u7FFB\u6EDA\u649E\u7834\u6CE1\u6CE1\u5899"],
  ["\u8DF3\u8FC7\u8349\u8393\u86CB\u7CD5", "\u6ED1\u94F2\u7A7F\u7CD6\u6756", "\u7FFB\u6EDA\u649E\u788E\u5DE7\u514B\u529B"]
];
const coords = [[29, 91], [73, 82], [69, 66], [23, 57], [46, 48], [78, 41], [31, 33], [36, 24], [66, 20], [35, 15], [17, 9], [53, 5]];
const saveKey = "avo.journey.1";
let profile = { version: 2, best: [], runs: [] }, saved = true;
let profileStore = null;
let pendingWrite = Promise.resolve();
async function readProfile() {
  try {
    const bridge = window.xhs;
    const sdk = bridge && bridge.miniTool;
    const options = bridge && (bridge.launchOptions || sdk && typeof sdk.getLaunchOptions === "function" && await sdk.getLaunchOptions());
    const version = Math.floor(Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion) / 1e3);
    if (bridge && !version) {
      saved = false;
      return;
    }
    if (!bridge || version < 9460) {
      profileStore = { read: () => localStorage.getItem(saveKey), write: (data) => localStorage.setItem(saveKey, data) };
    } else if (sdk && typeof sdk.getStorage === "function" && typeof sdk.setStorage === "function") {
      profileStore = {
        read: async () => {
          const result2 = await sdk.getStorage({ key: saveKey });
          return result2.data;
        },
        write: async (data) => {
          const result2 = await sdk.setStorage({ key: saveKey, data });
          if (!result2 || result2.errMsg !== "setStorage:ok") throw Error("\u4FDD\u5B58\u672A\u786E\u8BA4");
        }
      };
    }
    if (!profileStore) {
      saved = false;
      return;
    }
    const raw = await profileStore.read();
    if (raw !== null && raw !== "") {
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.best) || !Array.isArray(data.runs)) throw Error("\u5B58\u6863\u683C\u5F0F\u4E0D\u6B63\u786E");
      profile = data.version === 2 ? data : { version: 2, best: data.best.slice(0, 8), runs: [], legacyRuns: data.runs };
    }
  } catch (error) {
    saved = false;
    profileStore = null;
  }
}
function persist() {
  if (!profileStore) {
    saved = false;
    return;
  }
  const data = JSON.stringify(profile);
  pendingWrite = pendingWrite.then(() => profileStore.write(data)).then(() => {
    saved = true;
  }, () => {
    saved = false;
    if (mode === "result" && !panel.querySelector(".save-error")) {
      const status = document.createElement("p");
      status.className = "save-error";
      status.textContent = "\u672C\u6B21\u8FDB\u5EA6\u672A\u4FDD\u5B58";
      panel.appendChild(status);
    }
  });
}
function unlocked() {
  let u = 1;
  while (u < 12 && profile.best[u - 1]) u++;
  return u;
}
function thresholds(n) {
  const len = lengths[n - 1];
  return [len, Math.round(len * 0.18) * 10, Math.round(len * 0.25) * 10];
}
function stars(n, points) {
  return thresholds(n).filter(v => points >= v).length;
}
function earnedStars(n) {
  const points = profile.best[n - 1] || 0;
  if (Array.isArray(profile.earnedStars)) return profile.earnedStars[n - 1] || 0;
  const len = [800, 900, 800, 900, 800, 900, 800, 1100, 950, 1000, 1500, 2000][n - 1];
  return [len, Math.round(len * 0.18) * 10, Math.round(len * 0.25) * 10].filter(v => points >= v).length;
}
function page(state, content, style = "sheet") {
  clearBufferedAction();
  release();
  keys.clear();
  mode = state;
  panel.className = style;
  panel.hidden = false;
  panel.innerHTML = content;
  root.classList.add("menu-view");
  root.classList.toggle("atlas-view", style === "atlas");
  root.classList.toggle("sheet-view", style.indexOf("sheet") === 0);
  document.querySelector("#rush").hidden = true;
  panel.scrollTop = 0;
}
function actions(label, cb) {
  const row = document.createElement("div");
  row.className = "actions";
  row.innerHTML = "<button>\u9009\u5173</button><button>" + label + "</button>";
  row.firstChild.onclick = () => atlas(level);
  row.lastChild.onclick = cb;
  panel.append(row);
}
function home() {
  page("home", '<button>开始游戏</button><button class="scores">\u{1F3C6} \u6392\u884C\u699C</button>', "home");
  panel.lastChild.hidden = rankDenied;
  panel.firstChild.onclick = showStartGuide;
  panel.lastChild.onclick = () => rankings(true);
}
function atlas(selected = unlocked(), from = selected) {
  if (!mapReady) {
    page("map-loading", '<h1>正在加载地图…</h1><button type="button">返回首页</button>');
    panel.firstElementChild.onclick = home;
    return;
  }
  const limit = unlocked();
  if ([1, 3, 5].includes(limit)) comic((limit - 1) / 2);
  page("map", '<div class="land"><button class="ranking">\u{1F3C6} \u6392\u884C\u699C</button></div>', "atlas");
  const land = panel.firstChild;
  land.firstChild.hidden = rankDenied;
  land.firstChild.onclick = () => rankings(false);
  const back = document.createElement("button");
  back.className = "backhome";
  back.textContent = "\u2039 \u9996\u9875";
  back.onclick = home;
  panel.prepend(back);
  coords.forEach(([a, b], i) => {
    const n = i + 1, btn = document.createElement("button");
    btn.className = "stage " + (n === 12 ? "trial " : "") + (n > limit ? "locked" : n === limit ? "current" : "");
    btn.style.cssText = "left:" + a + "%;top:" + b + "%";
    btn.innerHTML = n + "<small>" + (n > limit ? "\u{1F512}" : "\u2605".repeat(earnedStars(n))) + "</small>";
    const nameplate = document.createElement("span");
    nameplate.className = "stage-name";
    nameplate.textContent = names[i];
    btn.appendChild(nameplate);
    btn.setAttribute("aria-label", "\u7B2C" + n + "\u5173 " + names[i] + (n > limit ? "，尚未解锁" : ""));
    btn.onclick = () => {
      if (n > limit) return;
      level = n;
      brief();
    };
    land.append(btn);
  });
  const hero = document.createElement("img");
  hero.src = "compact/hero.webp";
  land.append(hero);
  function locate(n) {
    const [a, b] = coords[n - 1];
    hero.style.left = a + (a > 56 ? -17 : 17) + "%";
    hero.style.top = b + "%";
    panel.scrollTop = land.offsetHeight * b / 100 - panel.clientHeight * 0.6;
  }
  locate(from);
  if (from !== selected) requestAnimationFrame(() => {
    if (mode === "map" && hero.isConnected) {
      hero.style.transition = "left .7s, top .7s";
      locate(selected);
    }
  });
}
function rankings(fromHome = false) {
  const totals = rankTotals();
  page("rank", '<div class="rank-top"><button type="button" class="rank-back"></button><h1>排行榜</h1><div class="rank-progress">本机进度 · ' + totals[0] + ' 关 · ' + totals[1] + ' 星</div><div class="rank-tabs"></div></div><div class="rank-list"><div class="records"></div></div>', "sheet rank-page");
  const tabs = panel.querySelector('.rank-tabs');
  const back = panel.querySelector('.rank-back');
  back.textContent = fromHome ? '返回首页' : '返回地图';
  back.onclick = fromHome ? home : () => atlas();
  function select(index) {
    tabs.querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const list = document.createElement('div');
    list.className = 'records';
    list.setAttribute('aria-live', 'polite');
    const viewport = panel.querySelector('.rank-list');
    viewport.replaceChild(list, viewport.firstElementChild);
    viewport.scrollTop = 0;
    showRankBoard(index, list);
  }
  rankBoards.forEach((board, index) => {
    const button = document.createElement('button');
    button.textContent = board.title;
    button.onclick = () => select(index);
    tabs.appendChild(button);
  });
  if (rankDenied) tabs.hidden = true;
  select(0);
}
let finishAge = 0, finish;
const comicCache = /* @__PURE__ */ new Map();
function comic(theme) {
  if (!comicCache.has(theme)) {
    const image = new Image();
    image.src = "compact/lesson" + theme + ".webp";
    comicCache.set(theme, image);
    image.onerror = () => comicCache.delete(theme);
  }
  return comicCache.get(theme);
}
function levelComic(theme, lesson, intro) {
  const article = document.createElement("article");
  if (intro) {
    const source = comic(theme).src;
    lessons[theme].forEach((text, index) => {
      const frame = document.createElement("figure");
      if (theme === 1 && index === 0) frame.className = "duck";
      else {
        frame.style.backgroundImage = 'url("' + source + '")';
        frame.style.backgroundSize = "300% 100%";
        frame.style.backgroundPosition = (index * 50) + "% center";
      }
      const caption = document.createElement("figcaption");
      caption.textContent = text;
      frame.appendChild(caption);
      article.appendChild(frame);
    });
  }
  if (lesson === 7 || lesson === 8) {
    article.insertAdjacentHTML("beforeend", '<div class="gateComic">\n   <svg viewBox="0 0 150 80" aria-hidden="true">\n   <path fill="#6631b1" stroke="#39165b" stroke-width="5" d="M13 80V44a46 40 0 0 1 92 0v36Z"/>\n   <path fill="#b96aff" stroke="#ffe0ff" stroke-width="3" d="M23 80V44a36 31 0 0 1 72 0v36Z"/>\n   <path fill="#fff" d="M37 28h12l14 16-14 16H37l14-16zm21 0h12l14 16-14 16H58l14-16z"/>\n   <g stroke="#39250e" stroke-width="3" stroke-linecap="round">\n   <path d="M102 47l-15-7m40 6 13-13m-36 30-10 10m28-10 13 7" stroke-width="6"/>\n   <path fill="#ebf688" stroke="#395810" stroke-width="5" d="M99 30Q105 5 121 19Q130 26 132 46Q137 65 116 68Q83 70 99 30Z"/>\n   <circle cx="113" cy="53" r="10" fill="#ba5726"/><path d="M103 31v4m15-5v4m-9 5h4"/>\n   </g><path fill="#ffed68" d="M129 20l7-17 6 4zm5 4 14-10v7zM7 10l5 9 8 3-8 3-5 10-2-10-5-3 5-3z"/>\n   </svg><div><b>\u7D2B\u95E8\u52A0\u901F</b><br>\u7A7F\u8FC7\u7D2B\u95E8\u52A0\u901F<br>\u7A7F\u8FC7\u7EFF\u95E8\u6062\u590D\u5E38\u901F</div></div>');
  }
  if (lesson === 7 || lesson === 8) {
    article.insertAdjacentHTML("beforeend", '<div class="gateComic tremor">\n   <svg viewBox="0 0 150 80" aria-hidden="true">\n   <path fill="#af5029" d="M0 63l55-7 14 5-11 9 12 10H0zm150 0L92 56l-12 6 10 6-10 12h70"/>\n   <g fill="none" stroke="#722c19" stroke-width="4" stroke-linecap="round">\n   <path d="M37 20L21 34l12 3-13 14m90-32 16 9-8 7 14 10M48 42l-9 7m54-13 11 5"/>\n   <g transform="rotate(-13 70 36)"><path fill="#ebf688" stroke="#395810" stroke-width="5" d="M46 35Q56 5 70 6Q85 4 95 36Q104 58 70 60Q36 58 46 35Z"/>\n   <circle cx="70" cy="44" r="10" fill="#ba5726"/><path d="M55 21l5 4-5 2m29-6-5 4 5 2M67 30q3-5 6 0"/></g></g>\n   </svg><div><b>\u7A81\u53D1\u5730\u9707</b><br>\u7EA2\u8272\u8B66\u544A\u540E\u753B\u9762\u6643\u52A8<br>\u7167\u5E38\u63A7\u5236\u65B9\u5411</div></div>');
  }
  if (lesson === 9) {
    article.innerHTML = '<div class="gateComic fogLesson"><svg viewBox="0 0 150 95" aria-hidden="true">\n   <path d="M9 71L42 20H108L141 71Z" fill="#d69c62" stroke="#724429" stroke-width="3"/>\n   <path d="M26 45H124" stroke="#683519" stroke-width="9" stroke-linecap="round"/>\n   <rect x="42" y="32" width="66" height="26" rx="6" fill="#ffb752" stroke="#814116" stroke-width="4"/>\n   <path d="M27 80a16 16 0 1 1 4-31q4-19 26-13c8-25 47-24 49 5q17-3 21 12a14 14 0 1 1-2 27Z" fill="#f4fcff" stroke="#407698" stroke-width="4"/>\n   <path d="M44 66h28m8 0h19" stroke="#97cfe4" stroke-width="5" stroke-linecap="round"/></svg>\n   <div><b>\u8BB0\u5FC6\u96FE</b><br>\u5148\u8BB0\u4F4F\u524D\u65B9\u7684\u969C\u788D<br>\u96FE\u8D77\u540E\u51ED\u8BB0\u5FC6\u8EB2\u907F</div></div>';
  }
  if (lesson >= 10) {
    article.innerHTML = '<div class="gateComic fogLesson"><svg viewBox="0 0 150 110" aria-hidden="true">\n   <path d="M16 19Q65 4 131 18L79 97 62 99Z" fill="#5596ba"/>\n   <g stroke-linecap="round" stroke-width="8" fill="none" stroke="#e7ffff">\n   <path d="M16 19Q72 39 131 18M32 41Q75 57 116 37M48 63Q75 73 100 58M59 81Q76 88 88 77"/></g>\n   <path d="M45 80H9l13-14M9 80l13 14M105 80h36l-13-14m13 14-13 14" fill="none" stroke="#933f17" stroke-width="6"/></svg>\n   <div><b>\u6A2A\u626B\u9F99\u5377\u98CE</b><br>\u770B\u51C6\u98CE\u67F1\u79FB\u52A8\u65B9\u5411<br>\u63D0\u524D\u6ED1\u5411\u7A7A\u4F4D</div></div>';
  }
  return article;
}

function controlsComic() {
  const article = document.createElement("article");
  article.className = "controls-comic";
  const drawings = ["jump", "roll", "slide"].map(id => {
    const button = document.getElementById(id);
    return '<div class="action-art action-art-' + id + '">' + button.innerHTML + '<span>' + button.getAttribute('aria-label') + '</span></div>';
  });
  article.innerHTML = `
    <div class="comic-frame">
      <h3>左手移动</h3><div class="steer-demo"><img src="compact/hero.webp" alt="">
      <div class="steer-art" aria-hidden="true"><span>‹</span><i></i><span>›</span></div></div>
      <p>按住滑块<br>左右拖动来换道</p>
    </div>
    <div class="comic-frame">
      <h3>右手动作</h3>
      <div class="action-art-row">${drawings.join("")}</div>
      <p>点一下，做对应动作</p>
    </div>`;
  return article;
}

function comicPager(pages) {
  if (!pages.length) return;
  const viewer = document.createElement("div");
  viewer.className = "comic-viewer";
  viewer.innerHTML = '<h2 aria-live="polite"></h2><div class="comic-page"></div>';
  const pagination = document.createElement("div");
  pagination.className = "comic-pagination";
  pagination.innerHTML = '<button type="button">上一页</button><output aria-live="polite"></output><button type="button">下一页</button>';
  const [prev, count, next] = pagination.children;
  let current = 0;
  function show() {
    const [title, article] = pages[current];
    viewer.firstChild.textContent = title;
    const slot = viewer.lastChild;
    slot.textContent = "";
    slot.appendChild(article);
    count.textContent = (current + 1) + " / " + pages.length;
    prev.disabled = current === 0;
    next.disabled = current === pages.length - 1;
    panel.classList.toggle("gate-view", !!article.querySelector(".gateComic"));
  }
  prev.onclick = () => {if (current > 0) {current--;show()}};
  next.onclick = () => {if (current + 1 < pages.length) {current++;show()}};
  panel.appendChild(viewer);
  if (pages.length > 1) panel.appendChild(pagination);
  show();
}

function showStartGuide() {
  page("guide", '<div class="start-guide-card"><button type="button" class="guide-close" aria-label="关闭操作漫画，进入地图">×</button><h1>双手怎么操作</h1></div>');
  const card = panel.firstElementChild;
  card.appendChild(controlsComic());
  card.firstElementChild.onclick = () => atlas();
}

const commentDrafts = {
  3: [
    "牛油果跑进小鸭水道啦！你觉得厨房里哪个障碍最难躲？",
    "下一站是小鸭水道！一路换道躲水柱，感觉手指都在跑酷。",
    "小黄鸭看着这么乖，居然是路障。牛油果快跑越玩越上头！"
  ],
  6: [
    "甜品区到了！草莓蛋糕和糖杖，你觉得哪个更难躲？",
    "糖杖从头顶过去的那一下真爽！牛油果快跑的滑铲太好玩了。",
    "甜品区看着像来吃点心，一开跑才发现还得练反应。这关我想再来一遍！"
  ],
  9: [
    "下一站是记忆雾！紫门加速和地震，你更怕哪个？",
    "前面有障碍，雾一起来就看不见了。记住位置再躲过去，这个设计好有意思。",
    "刚适应了紫门加速，又跑进记忆雾。每关都有点新花样，越跑越想看下一关！"
  ]
};

function showCommentInvite() {
  const stage = level;
  const drafts = commentDrafts[stage];
  const draft = drafts[Math.floor(Math.random() * drafts.length)];
  page("comment-invite", '<div class="start-guide-card comment-invite"><h1></h1><img class="invite-shot" alt="本关游戏截图"><div class="actions"><button type="button">直接继续</button><button type="button">去评论</button></div><small class="invite-status" role="status"></small></div>');
  panel.querySelector("h1").textContent = "下一站，" + names[stage - 1] + "！";
  const screenshot = panel.querySelector(".invite-shot");
  screenshot.src = "compact/comment-" + stage + ".jpg";
  const [continueButton, commentButton] = panel.querySelectorAll(".actions button");
  const status = panel.querySelector(".invite-status");
  const bridge = window.xhs;
  const sdk = bridge && bridge.miniTool;
  const env = bridge && bridge.launchOptions && bridge.launchOptions.miniToolEnv;
  const version = Math.floor(Number(env && env.buildVersion) / 1000);
  const supported = sdk && typeof sdk.interactionOpenApi === "function" && (!version || version >= 9490);
  commentButton.hidden = !supported;
  function rememberInvite() {
    if (!profile.commentInvitesSeen) profile.commentInvitesSeen = {};
    profile.commentInvitesSeen[stage] = true;
    persist();
  }
  continueButton.onclick = () => {
    rememberInvite();
    brief();
  };
  commentButton.onclick = async () => {
    commentButton.disabled = true;
    status.textContent = "正在打开评论区…";
    rememberInvite();
    const payload = {
      action: "post_comment",
      content: draft,
      miniToolSnapshotInfo: JSON.stringify({page: "level-intro", level: stage})
    };
    if (screenshot.complete && screenshot.naturalWidth && typeof sdk.writeTempFile === "function") {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = screenshot.naturalWidth;
        canvas.height = screenshot.naturalHeight;
        canvas.getContext("2d").drawImage(screenshot, 0, 0);
        const file = await sdk.writeTempFile({data: canvas.toDataURL("image/jpeg", 0.88)});
        if (file && file.filePath) {
          payload.media_bean = [{media_type: "image", cover_image_url: file.filePath}];
        }
      } catch (error) {
        // Open the text draft if the client cannot attach the screenshot.
      }
    }
    await pendingWrite;
    if (!commentButton.isConnected) return;
    try {
      const result = await sdk.interactionOpenApi({payload, saveToAlbum: false});
      if (result && result.routed) {
        if (commentButton.isConnected) brief();
        return;
      }
    } catch (error) {
      // The invite stays optional even when the client declines the route.
    }
    status.textContent = "评论区暂时打不开，可以直接继续。";
    commentButton.disabled = false;
  };
}

function brief(theme = themeAt(0)) {
  const seen = profile.commentInvitesSeen && profile.commentInvitesSeen[level];
  const legacySeen = level === 3 && profile.level3InviteSeen;
  if (commentDrafts[level] && unlocked() >= level && !seen && !legacySeen && !profile.best[level - 1]) {
    showCommentInvite();
    return;
  }
  const title = "<h1>第 " + level + " 关 · " + names[level - 1] + "</h1><p>" +
    lengths[level - 1] + " 米　★ " + thresholds(level).join(" / ") + "</p>";
  page("book", title);
  const intro = [1, 3, 5].includes(level);
  const pages = [];
  if (intro || level >= 7) pages.push(["本关提示", levelComic(theme, level, intro)]);
  comicPager(pages);
  actions("开始挑战", startRun);
}

function pauseComics() {
  page("pause", "<h1>暂停</h1><p>第 " + level + " 关 · " + names[level - 1] + "</p>");
  const pages = [["双手怎么操作", controlsComic()]];
  const theme = themeAt(distance);
  pages.push(["当前场景 · " + places[theme], levelComic(theme, 0, true)]);
  if (level >= 7) pages.push(["加速门与地震", levelComic(theme, 7, false)]);
  if (level >= 9) pages.push(["记忆雾", levelComic(theme, 9, false)]);
  if (level >= 10) pages.push(["横扫龙卷风", levelComic(theme, 10, false)]);
  comicPager(pages);
  actions("继续", resume);
}
function resume() {
  panel.hidden = true;
  panel.className = "";
  root.classList.remove("menu-view", "atlas-view", "sheet-view");
  mode = "play";
  last = performance.now();
}
function startRun() {
  clearBufferedAction();
  if (window.restartRunMusic) window.restartRunMusic();
  for (const item of sections.values()) retire(item);
  sections.clear();
  seed = level * 32401;
  finishAge = 0;
  action = "";
  cause = "";
  age = landing = distance = x = move = lift = vy = slip = time = tilt = 0;
  schedule(true);
  resume();
  render();
}
function result(won) {
  if (mode === "result") return;
  if (window.stopRunMusic) window.stopRunMusic();
  if (window.playGameEffect) window.playGameEffect(won ? "win" : "fail");
  const points = score(), n = level, prior = unlocked(), count = stars(n, points);
  if (won) {
    if (!Array.isArray(profile.earnedStars)) {
      profile.earnedStars = lengths.map((_, index) => earnedStars(index + 1));
    }
    profile.earnedStars[n - 1] = Math.max(profile.earnedStars[n - 1] || 0, count);
    profile.best[n - 1] = Math.max(points, profile.best[n - 1] || 0);
    if (n === 12) {
      profile.runs.push({ m: Math.floor(distance), score: points });
      profile.runs.sort((a, b) => b.score - a.score || b.m - a.m);
      profile.runs.length = Math.min(10, profile.runs.length);
    }
    persist();
  }
  const advance = unlocked() > prior;
  page("result", "<h1>" + (won ? "\u95EF\u5173\u6210\u529F\uFF01" : "\u518D\u8BD5\u4E00\u6B21\uFF01") + "</h1>" + (won ? '<div class="stars">' + "\u2605".repeat(count) + "\u2606".repeat(3 - count) + "</div>" : '<img alt="\u725B\u6CB9\u679C\u6CE5" width="412" height="331" style="height:auto;aspect-ratio:412/331" src="' + document.getElementById("mashAsset").src + '">') + '<div class="finalscore">' + points + " \u5206</div><p>" + (won ? advance ? "\u7B2C " + (n + 1) + " \u5173\u5DF2\u89E3\u9501" : "\u6311\u6218\u6210\u529F" : cause) + (saved ? "" : "<br>\u5B58\u6863\u4E0D\u53EF\u7528") + "</p>", won ? "sheet win" : "sheet");
  actions(won && n < 12 ? "\u4E0B\u4E00\u5173" : "\u518D\u6765\u4E00\u6B21", () => {
    if (won && n < 12) {
      const oldTheme = themeAt(0);
      level++;
      if (level >= 7 || themeAt(0) !== oldTheme) {
        brief();
        return;
      }
    }
    startRun();
  });
  if (won) panel.querySelector("button").onclick = () => atlas(Math.min(12, n + 1), n);
  if (n === 12) {
    const btn = document.createElement("button");
    btn.textContent = "排行榜";
    btn.className = "result-rank";
    btn.hidden = rankDenied;
    btn.onclick = rankings;
    panel.append(btn);
  }
}
function makeFinish() {
  finish = group();
  finish.tape = [];
  const flag = document.createElement("canvas");
  flag.width = 128;
  flag.height = 96;
  const pen = flag.getContext("2d");
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
    pen.fillStyle = (i + j) % 2 ? "#fff" : "#251b14";
    pen.fillRect(i * 16, j * 16, 16, 16);
  }
  const checker = flat(16777215, { map: new T.CanvasTexture(flag), side: T.DoubleSide });
  const red = standard(16717089, { side: T.DoubleSide, emissive: 6619136 });
  for (const s of [-1, 1]) {
    box(finish, butter, s * 2.34, 1.6, 0, 0.09, 3.2, 0.09);
    ball(finish, butter, s * 2.34, 3.2, 0, 0.135, 0.135, 0.135);
    mesh(finish, plane, checker, s * 1.81, 2.68, 0, 1, 0.75);
    finish.tape.push(mesh(finish, new T.PlaneGeometry(1, 0.37, 22, 1), red, 0, 0.88, 0));
  }
  finish.bits = Array.from({ length: 54 }, (_, i) => mesh(finish, plane, [pink, butter, mint, icing][i % 4], 0, 0, 0, 0.084, 0.14));
}
function finishView() {
  finish.visible = lengths[level - 1] - distance < 55;
  if (!finish.visible) return;
  finish.position.z = -lengths[level - 1] - 4.2;
  const t = Math.min(1, finishAge * 1.65);
  finish.tape.forEach((m, i) => {
    const s = i ? 1 : -1, end = x + (2.34 * s - x) * t * 0.8;
    m.position.x = (2.34 * s + end) / 2;
    m.scale.x = Math.abs(2.34 * s - end);
    const p = m.geometry.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const f = 0.5 - s * p.getX(j);
      p.setZ(j, 0.1 * Math.sin(f * 12 + time * 4) + t * f * 1.3);
      p.setY(j, (j < 23 ? 0.18 : -0.18) + t * f * 0.55 * Math.sin(f * 7 + time * 9));
    }
    p.needsUpdate = true;
  });
  finish.bits.forEach((m, i) => {
    m.visible = t > 0;
    m.position.set(Math.sin(i * 13) * t * 3, 1 + t * (2.8 + Math.sin(i) * 2) - finishAge ** 2 * 2, t * Math.cos(i));
    m.rotation.set(t * i, 0, i + t * 9);
  });
}
