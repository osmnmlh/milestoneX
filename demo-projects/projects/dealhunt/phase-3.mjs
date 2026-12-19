import {total} from './phase-2.mjs';
export function closeDeal(d){
  if(d.closed)throw Error('ALREADY_CLOSED');
  const funded=total(d)>=d.minimum;
  return {...d,closed:true,funded,eligibleRefunds:funded?{}:{...d.contributions}};
}
