const rankBoards = [{title:'通关数', unit:'关'}, {title:'累计星星', unit:'星'}];
const rankAccepted = [0, 0];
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

function rankTotals() {
  return lengths.reduce((totals, _, index) => {
    const count = stars(index + 1, profile.best[index] || 0);
    return [totals[0] + Number(count > 0), totals[1] + count];
  }, [0, 0]);
}

function disableRank() {
  rankDenied = true;
  panel.querySelectorAll('.scores,.ranking,.result-rank,.rank-tabs').forEach(node => {node.hidden = true});
}

function syncRanks() {
  const totals = rankTotals();
  rankQueue = rankQueue.then(async () => {
    if (!totals[0]) return;
    const sdk = await getRankSdk();
    if (!sdk) return;
    for (let i = 0; i < totals.length; i++) {
      if (totals[i] <= rankAccepted[i]) continue;
      try {
        const result = await sdk.submitScore({board:i + 1, score:totals[i]});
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
    list.textContent = '当前只显示本机进度';
    return;
  }
  try {
    const cached = rankCache.get(index);
    let rows = cached && Date.now() - cached.time < 45000 ? cached.rows : null;
    if (!rows) {
      const delays = [500, 1000, 2000];
      for (let attempt = 0; ; attempt++) {
        try {
          const result = await sdk.getRankList({board:index + 1, period:'all'});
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
