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

    const record = document.createElement('p');
    record.textContent = `Hereford ${results.wins}–${results.losses}${results.ties ? `–${results.ties}` : ''} · ${season}–${season+1} season`;
    container.replaceChildren(record);
    if (!results.duals.length) return;
    const details = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = 'Completed dual scores';
    const list = document.createElement('ul');
    for (const dual of results.duals) {
      const item = document.createElement('li');
      const day = new Date(dual.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
      item.textContent = `${day} · Hereford ${dual.hereford}–${dual.away} ${dual.opponent}`;
      list.append(item);
    }
    details.append(title,list);
    container.append(details);
  } catch {
    container.textContent = 'Team record is temporarily unavailable.';
  }
}
void showMjwlRecord();
