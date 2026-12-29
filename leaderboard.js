const rankBoards = [{title:'基础篇星星榜', unit:'星', id:3}, {title:'进阶篇星星榜', unit:'星', id:4}, {title:'无尽积分榜', unit:'分', id:5}];
const rankAccepted = [0, 0, 0];
const rankCache = new Map();
let rankDenied = false;
let rankQueue = Promise.resolve();
let rankSdk;

async function getRankSdk() {
  if (rankDenied) return null;
  if (!rankSdk) {
    rankSdk = (async () => {
      const bridge = window.xhs;
      const sdk = bridge && bridge.miniTool;
      if (!sdk || typeof sdk.submitScore !== 'function' || typeof sdk.getRankList !== 'function') return null;
      const options = bridge.launchOptions || (typeof sdk.getLaunchOptions === 'function' && await sdk.getLaunchOptions());
      const version = Number(options && options.miniToolEnv && options.miniToolEnv.buildVersion);
      return Math.floor(version / 1000) >= 9510 ? sdk : null;
    })().catch(() => {rankSdk = null; return null});
  }
  return rankSdk;
}

function rankTotals(index = 0) {
  const stages = index === 0 ? basicLevels : advancedLevels;
  return stages.reduce((totals, stage) => {
    const count = earnedStars(stage);
    return [totals[0] + Number(count > 0), totals[1] + count];
  }, [0, 0]);
}

function disableRank() {
  rankDenied = true;
  panel.querySelectorAll('.scores,.ranking,.result-rank,.rank-tabs').forEach(node => {node.hidden = true});
}

function syncRanks() {
  const totals = [rankTotals(0)[1], rankTotals(1)[1], profile.endlessBest || 0];
  rankQueue = rankQueue.then(async () => {
    if (!totals.some(Boolean)) return;
    const sdk = await getRankSdk();
    if (!sdk) return;
    for (let i = 0; i < totals.length; i++) {
      if (totals[i] <= rankAccepted[i]) continue;
      try {
        const result = await sdk.submitScore({board:rankBoards[i].id, score:totals[i]});
        rankAccepted[i] = Math.max(totals[i], Number(result && result.score) || 0);
        rankCache.delete(i);
      } catch (error) {
        if (error && error.errCode === 1005) {disableRank(); break}
        if (error && error.errCode === 2004) {
          // An unknown write result must not be replayed in this session.
          rankAccepted[i] = totals[i];
        }
      }
    }
  });
  return rankQueue;
}

async function showRankBoard(index, list) {
  const meta = rankBoards[index];
  list.textContent = '正在加载…';
  await syncRanks();
  const sdk = await getRankSdk();
  if (!list.isConnected) return;
  if (!sdk) {
    list.textContent = index === 2
      ? '本机最高 ' + (profile.endlessBest || 0) + ' 分'
      : '本机累计 ' + rankTotals(index)[1] + ' 星' ;
    return;
  }
  try {
    const cached = rankCache.get(index);
    let rows = cached && Date.now() - cached.time < 45000 ? cached.rows : null;
    if (!rows) {
      const delays = [500, 1000, 2000];
      for (let attempt = 0; ; attempt++) {
        try {
          const result = await sdk.getRankList({board:meta.id, period:'all'});
          if (!Array.isArray(result.data)) throw Error('排行榜返回异常');
          rows = result.data;
          rankCache.set(index, {rows,time:Date.now()});
          break;
        } catch (error) {
          if (!error || error.errCode !== 2002 || attempt >= delays.length || !list.isConnected) throw error;
          await new Promise(resolve => setTimeout(resolve, delays[attempt]));
          if (!list.isConnected) return;
        }
      }
    }
    if (!list.isConnected) return;
    list.textContent = rows.length ? '' : '还没有玩家上榜';
    rows.forEach(entry => {
      const row = document.createElement('div');
      const player = document.createElement('b');
      const score = document.createElement('b');
      player.textContent = entry.rank + '. ' + (entry.nickname || '玩家');
      score.textContent = entry.score + ' ' + meta.unit;
      row.appendChild(player);
      row.appendChild(score);
      list.appendChild(row);
    });
  } catch (error) {
    if (error && error.errCode === 1005) disableRank();
    if (list.isConnected) list.textContent = rankDenied ? '当前只显示本机进度' : '排行榜暂时无法加载，稍后再试';
  }
}
