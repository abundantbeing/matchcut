export const runs = [[800,724,726],[808,670,730]]

export function comparison(pair = runs) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(row => Array.isArray(row) && row.length === 3 && row.every(t => Number.isInteger(t) && t >= 1 && t <= 9999))) throw new RangeError('Use three split times per lap, from 0.01 to 99.99 seconds.')
  const sum = row => row.reduce((total,t)=>total+t,0)
  const totals = pair.map(sum)
  const sectors = pair[1].map((time,i)=>time-pair[0][i])
  const gap = totals[1]-totals[0]
  const best = sectors.indexOf(Math.min(...sectors))
  const gains = -sum(sectors.filter(t=>t<0))
  const losses = sum(sectors.filter(t=>t>0))
  return {pair,totals,sectors,gap,best,gains,losses}
}

export function txt(time, signed = false) {
  return (time < 0 ? '−' : signed && time ? '+' : '') + (Math.abs(time)/100).toFixed(2)
}

export function replay(pair, sector, elapsed) {
  if (!Number.isFinite(elapsed) || elapsed < 0 || !Number.isInteger(sector) || sector < 0 || sector > 2) throw new RangeError('Choose a sector and a non-negative elapsed time.')
  return comparison(pair).pair.map(row => {
    const duration=row[sector]
    const time=Math.min(duration,Math.round(elapsed*100))
    return {duration,time,progress:Math.min(1,elapsed*100/duration),done:elapsed*100+1e-8>=duration}
  })
}
