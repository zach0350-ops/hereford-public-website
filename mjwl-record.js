'use strict';

async function showMjwlRecord() {
  const container = document.getElementById('mjwl-team-record');
  if (!container) return;

  const date = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date());
  const season = Number(date.slice(0,4)) - Number(Number(date.slice(5,7)) < 8);
  try {
    const response = await fetch('https://ceqelqrhugykwuydldwe.supabase.co/rest/v1/rpc/hereford_mjwl_team_results', {
      method: 'POST',
      headers: {apikey:'sb_publishable_MMsZ7JCChiarkfO6G2Tj7w_sGl3QIUz','Content-Type':'application/json'},
      body: JSON.stringify({p_start_year:season}),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Team record unavailable');
    const results = await response.json();
    if (!Array.isArray(results.duals)) throw new Error('Invalid team record');

    const layout = document.createElement('div');
    layout.className = 'mjwl-scoreboard-layout';
    const record = document.createElement('div');
    record.className = 'mjwl-season-record';
    const total = document.createElement('strong');
    total.textContent = `${results.wins}–${results.losses}${results.ties ? `–${results.ties}` : ''}`;
    record.append(total, `Hereford · ${season}–${season+1} season`);
    layout.append(record);

    const scores = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = 'Recent dual results';
    scores.append(heading);
    const recent = document.createElement('ul');
    recent.className = 'mjwl-score-list';
    const sorted = [...results.duals].sort((a, b) => b.date.localeCompare(a.date));
    for (const dual of sorted.slice(0, 4)) {
      const item = document.createElement('li');
      const outcome = document.createElement('span');
      outcome.className = 'mjwl-score-outcome';
      outcome.textContent = dual.hereford > dual.away ? 'Win' : dual.hereford < dual.away ? 'Loss' : 'Tie';
      const opponent = document.createElement('span');
      opponent.textContent = dual.opponent;
      const score = document.createElement('strong');
      score.textContent = `${dual.hereford}–${dual.away}`;
      score.setAttribute('aria-label', `Hereford ${dual.hereford}, ${dual.opponent} ${dual.away}`);
      item.append(outcome, opponent, score);
      recent.append(item);
    }
    scores.append(sorted.length ? recent : 'No official dual scores posted yet.');
    if (sorted.length > 4) {
      const details = document.createElement('details');
      details.className = 'mjwl-score-details';
      const title = document.createElement('summary');
      title.textContent = 'Earlier dual scores';
      const list = document.createElement('ul');
      for (const dual of sorted.slice(4)) {
        const item = document.createElement('li');
        const day = new Date(dual.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
        item.textContent = `${day} · Hereford ${dual.hereford}–${dual.away} ${dual.opponent}`;
        list.append(item);
      }
      details.append(title,list);
      scores.append(details);
    }
    layout.append(scores);
    container.replaceChildren(layout);
  } catch {
    container.textContent = 'Team record is temporarily unavailable.';
  }
}
void showMjwlRecord();
