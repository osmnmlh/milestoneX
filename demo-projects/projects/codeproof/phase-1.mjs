// Phase 1: parse only immutable public GitHub commit links.
export function commitProof(url){
  const m=/^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9_.-]{1,100})\/commit\/([0-9a-f]{40})\/?$/i.exec(url);
  if(!m||['.','..'].includes(m[2])) throw Error('INVALID_PROOF');
  return {owner:m[1],repo:m[2],sha:m[3].toLowerCase()};
}
