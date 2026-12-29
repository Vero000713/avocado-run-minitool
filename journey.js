const lengths = [200, 300, 300, 200, 300, 300, 200, 300, 500, 500, 500, 600, 600, 600, 400, 400, 300, 400, 800, 800, 1000, 1000, Infinity];
const names = ["阳光厨房", "跳过滚动鸡蛋", "厨房连跳练习", "小鸭水道", "漩涡激流", "极速水道", "草莓蛋糕道", "糖杖迷阵", "紫门加速", "震动甜品桥", "穿越记忆雾", "横扫龙卷风", "风雾换场", "极速风暴", "厨房障碍接力", "激流冲刺", "甜品接力", "奶油冲刺", "三景疾行", "风雾急转", "千米接力", "终点试炼"];
const places = ["\u9633\u5149\u53A8\u623F", "\u6C34\u6C60\u5192\u9669", "\u751C\u54C1\u4E50\u56ED"];
const lessons = [
  ["\u8DF3\u8FC7\u64C0\u9762\u6756", "\u6ED1\u94F2\u8EB2\u5200"],
  ["\u7ED5\u5F00\u5C0F\u9EC4\u9E2D\u548C\u6C34\u67F1", "\u6ED1\u94F2\u94BB\u9EC4\u74DC\u5708", "\u7FFB\u6EDA\u649E\u7834\u6CE1\u6CE1\u5899"],
  ["\u8DF3\u8FC7\u8349\u8393\u86CB\u7CD5", "\u6ED1\u94F2\u7A7F\u7CD6\u6756", "\u7FFB\u6EDA\u649E\u788E\u5DE7\u514B\u529B"]
];
// Keep existing save slots stable when adding stages to a scene.
const basicTracks = [[1, 2, 3, 15], [4, 5, 6, 16], [7, 8, 17, 18]];
const basicLevels = basicTracks.flat();
const advancedLevels = [9, 10, 11, 12, 13, 14, 19, 20, 21, 22];
const extraCourses = {15: 2, 16: 4, 17: 6, 18: 6, 19: 13, 20: 14, 21: 15, 22: 16};
function courseNumber(n = level) { return extraCourses[n] || (n < 3 ? n : n <= 5 ? n - 1 : n - 2); }
const stageTrack = n => basicTracks.find(track => track.includes(n)) || advancedLevels;
const stageNumber = n => stageTrack(n).indexOf(n) + 1;
const nextStage = n => stageTrack(n)[stageNumber(n)];
const endlessLevel = lengths.length;
function stageUnlocked(n) {
  const track = stageTrack(n);
  const previous = track[track.indexOf(n) - 1];
  return !previous || profile.best[previous - 1] > 0 || profile.best[n - 1] > 0;
}
const saveKey = "avo.journey.1";
let profile = { version: 2, kitchenStageAdded: true, waterStageAdded: true, best: [], runs: [] }, saved = true;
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
      if (!profile.kitchenStageAdded) {
        if (!Array.isArray(profile.earnedStars)) profile.earnedStars = profile.best.map((points, i) => {
          const len = [800,900,800,900,800,900,800,1100,950,1000,1500,2000][i];
          return [len, Math.round(len*.18)*10, Math.round(len*.25)*10].filter(v => points >= v).length;
        });
        profile.best.splice(2, 0, 0);
        profile.earnedStars.splice(2, 0, 0);
        const seen = profile.commentInvitesSeen || {};
        profile.commentInvitesSeen = {4:seen[3] || profile.level3InviteSeen, 7:seen[6], 10:seen[9]};
      }
      profile.kitchenStageAdded = true;
      if (!profile.waterStageAdded) {
        for (const scores of [profile.best, profile.earnedStars]) {
          if (Array.isArray(scores) && scores.length > 5) scores.splice(5, 0, 0);
        }
        profile.commentInvitesSeen = Object.fromEntries(
          Object.entries(profile.commentInvitesSeen || {}).map(([stage, seen]) =>
            [Number(stage) > 5 ? Number(stage) + 1 : stage, seen])
        );
        profile.waterStageAdded = true;
      }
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
  return stars(n, points);
}
function page(state, content, style = "sheet") {
  clearBufferedAction();
  release();
  keys.clear();
  mode = state;
  clearActionGuide();
  panel.removeAttribute("aria-busy");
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
let atlasMode = "basic";
function home() {
  page("home", '<div class="mode-buttons"><button class="mode-basic">🥑 <span>基础篇</span><i>›</i></button>' +
    '<button class="mode-advanced"><span class="mode-icon">✦</span><span>进阶篇</span></button>' +
    '<button class="mode-endless"><span class="mode-icon">∞</span><span>无尽模式</span></button></div>', "home mode-home");
  panel.querySelector(".mode-basic").onclick = () => {
    atlasMode = "basic";
    atlas();
  };
  panel.querySelector(".mode-advanced").onclick = () => atlas(advancedLevels[0]);
  panel.querySelector(".mode-endless").onclick = endlessHome;
}

function endlessHome() {
  page("rank", '<div class="rank-top"><h1>无尽积分榜</h1><div class="rank-progress">本机最高 · ' +
    (profile.endlessBest || 0) + ' 分</div></div>' +
    '<div class="rank-list"><div class="records" aria-live="polite"></div></div>' +
    '<div class="actions endless-rank-actions"><button>返回首页</button><button>开始跑酷</button></div>',
    "sheet rank-page endless-rank");
  const [back, run] = panel.querySelectorAll("button");
  back.onclick = home;
  run.onclick = () => { level = endlessLevel; startRun(); };
  showRankBoard(2, panel.querySelector(".records"));
}

function atlas(selected) {
  if (selected != null) atlasMode = advancedLevels.includes(selected) ? "advanced" : "basic";
  const advanced = atlasMode === "advanced";
  page("map", '<div class="track-header"><button aria-label="返回首页">‹</button><h1>' +
    (advanced ? "进阶篇" : "基础篇") + '</h1><button class="track-rank" aria-label="星星排行榜">★ ' + rankTotals(advanced ? 1 : 0)[1] + '</button></div><div class="track-list"></div>', "track-atlas");
  panel.querySelector(".track-header button").onclick = home;
  panel.querySelector(".track-rank").onclick = () => rankings(false, advanced ? 1 : 0);
  const list = panel.querySelector(".track-list");
  if (advanced) {
    renderAdvancedMap(list);
    return;
  }
  basicTracks.forEach((track, index) => {
    const strip = document.createElement("div");
    strip.className = "track-strip track-" + index;
    strip.innerHTML = '<h2>' + places[index] +
      '</h2><img class="track-hero" src="compact/cover-runner.webp" alt=""><div class="track-nodes"></div>';
    const nodes = strip.lastElementChild;
    for (const n of track) nodes.append(stageButton(n));
    list.append(strip);
  });
}
function stageButton(n) {
  const available = stageUnlocked(n), stars = earnedStars(n);
  const button = document.createElement("button");
  button.className = "track-node";
  button.disabled = !available;
  button.setAttribute("aria-label", "第 " + stageNumber(n) + " 关 " + names[n - 1] + (available ? "" : "，未解锁"));
  button.innerHTML = stageNumber(n) + (!available ? '<small class="track-lock">🔒</small>' :
    stars ? '<small class="track-stars">' + "★".repeat(stars) + "</small>" : "");
  button.onclick = () => { level = n; brief(); };
  return button;
}

function renderAdvancedMap(list) {
  list.className = "advanced-map";
  list.innerHTML = '<svg viewBox="0 0 100 250" preserveAspectRatio="none" aria-hidden="true"><defs><path id="advanced-route" d="M28 228H72Q91 228 91 204T72 181H28Q9 181 9 158T28 134H72Q91 134 91 110T72 87H28Q9 87 9 64T28 40H72"/></defs><use class="route-edge" href="#advanced-route"/><use class="route-deck" href="#advanced-route"/><use class="route-center" href="#advanced-route"/></svg>';
  advancedLevels.forEach((n, index) => {
    const button = stageButton(n);
    const row = Math.floor(index / 2);
    button.style.left = (index % 2 === row % 2 ? 28 : 72) + "%";
    button.style.top = (228 - row * 47) / 2.5 + "%";
    list.append(button);
  });
  panel.scrollTop = panel.scrollHeight;
}

function rankings(fromHome = false, initial = 0) {
  const totals = rankTotals(initial);
  page("rank", '<div class="rank-top"><button type="button" class="rank-back"></button><h1>排行榜</h1><div class="rank-progress">本机进度 · ' + totals[0] + ' 关 · ' + totals[1] + ' 星</div><div class="rank-tabs"></div></div><div class="rank-list"><div class="records"></div></div>', "sheet rank-page");
  const tabs = panel.querySelector('.rank-tabs');
  const back = panel.querySelector('.rank-back');
  back.textContent = fromHome ? "返回首页" : initial === 2 ? "返回无尽" : "返回地图";
  back.onclick = fromHome ? home : initial === 2 ? endlessHome : () => atlas(initial === 1 ? advancedLevels[0] : basicLevels[0]);
  function select(index) {
    const [cleared, stars] = rankTotals(index);
    panel.querySelector(".rank-progress").textContent = index === 2
      ? "本机最高 · " + (profile.endlessBest || 0) + " 分"
      : "本机进度 · " + cleared + " 关 · " + stars + " 星";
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
  select(initial);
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

function gestureMotion(direction) {
  return '<span aria-hidden="true" class="gesture-motion" data-motion="' + direction +
    '"><span class="gesture-trail"></span><span class="gesture-hand"></span></span>';
}

function controlsComic(theme = themeAt(0)) {
  const article = document.createElement("article");
  article.className = "gesture-comic";
  const frames = [
    ["jump", "上滑跳跃", "越过擀面杖和鸡蛋"],
    ["slide", "下滑滑铲", "从障碍下方滑过"],
    ["left", "左滑换道", "向左移动一条道"],
    ["right", "右滑换道", "向右移动一条道"]
  ];
  if (theme !== 0) frames.push(["roll", "点撞击", "击碎脆弱的障碍"]);
  article.innerHTML = frames.map(([direction, title, caption]) =>
    '<div class="gesture-frame" data-action="' + direction + '"><span class="gesture-art">' + gestureMotion(direction) + '</span><b>' + title + '</b><span>' + caption + '</span></div>'
  ).join("");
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
    viewer.firstChild.hidden = !title;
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
  const drafts = commentDrafts[courseNumber(stage)];
  const draft = drafts[Math.floor(Math.random() * drafts.length)];
  page("comment-invite", '<div class="start-guide-card comment-invite"><h1></h1><img class="invite-shot" alt="本关游戏截图"><div class="actions"><button type="button">直接继续</button><button type="button">去评论</button></div><small class="invite-status" role="status"></small></div>');
  panel.querySelector("h1").textContent = "下一站，" + names[stage - 1] + "！";
  const screenshot = panel.querySelector(".invite-shot");
  screenshot.src = "compact/comment-" + courseNumber(stage) + ".jpg";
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

function kitchenIntro() {
  if (level === 1) return [["本关操作", controlsComic(0)]];
  const article = document.createElement("article");
  if (level === 2) {
    article.className = "egg-comic";
    article.innerHTML = '<div class="egg-comic-art" aria-hidden="true">' +
      '<span class="egg-speed"></span><span class="egg-prop"></span>' +
      '<span class="egg-runner"></span>' + gestureMotion("jump") +
      '</div><b>上滑跳跃</b><span>跳过迎面滚来的鸡蛋</span>';
    return [["滚动鸡蛋", article]];
  }
  return challengeIntro("这一关没有任何提示了，<br>准备好挑战了吗？");
}

function challengeIntro(message) {
  const article = document.createElement("article");
  article.className = "challenge-intro";
  article.innerHTML = '<img src="compact/cover-runner.webp" alt="牛油果">' +
    '<b>' + message + '</b>';
  return [["", article]];
}

const stageEncouragement = [
  "阳光厨房开跑！先跳过第一根擀面杖吧！",
  "热身结束！滚来的鸡蛋也难不倒你吧？",
  "这次没有提示，相信你的手感！",
  "跳进小鸭水道！试试从水花旁绕过去。",
  "上一关跑得漂亮！这次自己闯过漩涡吧。",
  "水池开始提速了，你能挑战成功吗？",
  "欢迎来到甜品乐园！先跳过那块草莓蛋糕。",
  "糖杖拦路？来个漂亮的滑铲！",
  "新机制：紫门会加速，绿门恢复常速！",
  "新机制：红色预警一闪，跑道就要震动！",
  "新机制：迷雾会遮住障碍，先看清再过！",
  "龙卷风来回扫，你能抢到空位吗？",
  "场景说换就换，跟得上吗？",
  "风暴来了，试试把练过的招连起来！",
  "厨房最后一关，开跑就加速！一口气冲过去！",
  "保持这个速度，冲出最后一段激流！",
  "甜品跑道开始加速了，你能顺利过关吗？",
  "保持快节奏，冲过甜品区的终点彩带！",
  "三景连跑，能把刚练的招接起来吗？",
  "风和雾轮番上阵，稳住节奏！",
  "千米接力开始，冲过每一次换场！",
  "最后一站，把练过的招都用上！"
];

function brief() {
  const seen = profile.commentInvitesSeen && profile.commentInvitesSeen[level];
  const legacySeen = level === 4 && profile.level3InviteSeen;
  if (![3, 15, 16, 17, 18].includes(level) && commentDrafts[courseNumber()] && stageUnlocked(level) && !seen && !legacySeen && !profile.best[level - 1]) {
    showCommentInvite();
    return;
  }
  const trackIndex = basicTracks.indexOf(stageTrack(level));
  const trackTitle = ["厨房", "水池", "甜品"][trackIndex] || "进阶";
  page("book", '<span class="brief-stage">' + trackTitle + " " + stageNumber(level) + '</span>' +
    "<h1>" + names[level - 1] + '</h1><p class="brief-encouragement">' +
    stageEncouragement[level - 1] + '</p><small class="brief-distance">' + lengths[level - 1] + " m</small>");
  actions("开始挑战", startRun);
}

function pauseComics() {
  if (level === endlessLevel) {
    page("pause", '<h1>暂停</h1><p>无尽模式</p><div class="actions"><button>退出本局</button><button>继续</button></div>');
    const [quit, play] = panel.querySelectorAll("button");
    quit.onclick = () => result(false);
    play.onclick = resume;
    return;
  }
  page("pause", "<h1>暂停</h1><p>第 " + stageNumber(level) + " 关 · " + names[level - 1] + "</p>");
  const pages = level <= 3 ? kitchenIntro() : [];
  const theme = themeAt(distance);
  if (theme !== 0 && ([4, 7].includes(level) || advancedLevels.includes(level))) pages.push(["当前场景 · " + places[theme], levelComic(theme, 0, true)]);
  if (courseNumber() >= 7) pages.push(["加速门与地震", levelComic(theme, 7, false)]);
  if (courseNumber() >= 9) pages.push(["记忆雾", levelComic(theme, 9, false)]);
  if (courseNumber() >= 10) pages.push(["横扫龙卷风", levelComic(theme, 10, false)]);
  comicPager(pages);
  actions("继续", resume);
}
function resume() {
  panel.hidden = true;
  panel.className = "";
  root.classList.remove("menu-view", "atlas-view", "sheet-view");
  root.classList.toggle("no-impact", themeAt(distance) === 0);
  mode = "play";
  last = performance.now();
}
function startRun() {
  if (!mapReady) {
    const button = panel.querySelector(".actions button:last-child");
    button.textContent = "赛道准备中…";
    button.disabled = true;
    pendingStart = button;
    return;
  }
  clearBufferedAction();
  taughtObstacles.clear();
  swipeLane = 0;
  trainingWait = null;
  trainingPassed.clear();
  clearActionGuide();
  if (window.restartRunMusic) window.restartRunMusic();
  for (const item of sections.values()) retire(item);
  sections.clear();
  seed = level * 32401;
  finishAge = 0;
  action = "";
  cause = null;
  age = landing = distance = x = move = lift = vy = slip = time = tilt = 0;
  schedule(true);
  resume();
  render();
}
const failureTips = {
  0: "上滑跳过擀面杖。",
  1: "向夹子伸出的反方向滑动，换到安全车道。",
  2: "下滑滑铲，从横刀底下钻过去。",
  4: "鸡蛋滚近时，向上滑动跳过去。",
  5: "左右滑动换道，绕开打蛋器。",
  6: "上滑跳过海绵。",
  7: "左右滑动，换到水柱另一侧的车道。",
  8: "下滑滑铲，穿过黄瓜拱圈。",
  9: "左右滑到边道，绕开小黄鸭。",
  10: "接近泡沫墙时，点击左下角的撞击按钮撞破它。",
  11: "提前换到远离漩涡的一侧。",
  12: "上滑跳过奶油蛋糕。",
  14: "下滑滑铲，从糖杖底下钻过去。",
  16: "接近巧克力墙时，点击左下角的撞击按钮。",
  17: "上滑跳过弹跳糖。",
  wind: "看准龙卷风横移的方向，提前滑向空出的车道。"
};

function result(won) {
  clearActionGuide();
  if (mode === "result") return;
  if (window.stopRunMusic) window.stopRunMusic();
  if (window.playGameEffect) window.playGameEffect(won ? "win" : "fail");
  const points = score(), n = level;
  if (n === endlessLevel) {
    profile.endlessBest = Math.max(points, profile.endlessBest || 0);
    persist();
    syncRanks();
    page("result", '<h1>无尽挑战结束</h1><div class="finalscore">' + points +
      ' 分</div><p>最高 ' + profile.endlessBest + ' 分</p>' +
      '<div class="actions"><button>返回无尽</button><button>再跑一次</button></div><button class="result-rank">🏆 无尽积分榜</button>');
    const [back, again, rank] = panel.querySelectorAll("button");
    back.onclick = endlessHome;
    again.onclick = startRun;
    rank.onclick = endlessHome;
    return;
  }
  const next = nextStage(n), count = stars(n, points);
  const wasAvailable = next && stageUnlocked(next);
  if (won) {
    if (!Array.isArray(profile.earnedStars)) {
      profile.earnedStars = lengths.map((_, index) => earnedStars(index + 1));
    }
    profile.earnedStars[n - 1] = Math.max(profile.earnedStars[n - 1] || 0, count);
    profile.best[n - 1] = Math.max(points, profile.best[n - 1] || 0);
    if (n === advancedLevels.at(-1)) {
      profile.runs.push({ m: Math.floor(distance), score: points });
      profile.runs.sort((a, b) => b.score - a.score || b.m - a.m);
      profile.runs.length = Math.min(10, profile.runs.length);
    }
    persist();
    syncRanks();
  }
  const advance = won && next && !wasAvailable && stageUnlocked(next);
  const heading = won ? "闯关成功！" : "再试一次！";
  const rating = won ? '<div class="stars">' + "★".repeat(count) + "☆".repeat(3 - count) + "</div>" : "";
  const message = won
    ? "<p>" + (advance ? "第 " + stageNumber(next) + " 关已解锁" : "挑战成功") + "</p>"
    : '<p class="failure-tip">' + (failureTips[cause] || "留意前方的障碍，提前准备动作。") + "</p>";
  page("result", "<h1>" + heading + "</h1>" + rating +
    '<div class="finalscore">' + points + " 分</div>" + message +
    (saved ? "" : "<p>存档不可用</p>"), won ? "sheet win" : "sheet");
  actions(won && next ? "下一关" : won ? "返回地图" : "再来一次", () => {
    if (won && next) {
      level = next;
      brief();
    } else if (won) atlas(n);
    else startRun();
  });
  if (n === advancedLevels.at(-1)) {
    const btn = document.createElement("button");
    btn.textContent = "排行榜";
    btn.className = "result-rank";
    btn.hidden = rankDenied;
    btn.onclick = () => rankings(false, 1);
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
