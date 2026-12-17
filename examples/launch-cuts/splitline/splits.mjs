import { strict as assert } from 'node:assert'
import { comparison, replay, runs, txt } from './timing.mjs'

const lap = comparison(runs)
assert.deepEqual(lap.sectors, [8,-54,4])
assert.deepEqual(lap.totals, [2250,2208])
assert.equal(lap.gains, 54)
assert.equal(lap.losses, 12)
assert.equal(lap.best, 1)
assert.equal(lap.gap, -42)
assert.equal(txt(lap.gap,true),'−0.42')
assert.equal(txt(lap.losses,true),'+0.12')
assert.equal(txt(0,true),'0.00')
assert.deepEqual(replay(runs,1,6.70).map(car=>car.done),[false,true])
assert.deepEqual(replay(runs,1,7.24).map(car=>car.done),[true,true])
assert.throws(()=>comparison([[1,2,3],[1,0,3]]))
assert.throws(()=>replay(runs,3,0))
for(let slide=-65;slide<=65;slide++){
  const pair=[runs[0],runs[1].map(t=>t+slide)]
  const {gap,sectors,losses,gains}=comparison(pair)
  assert.equal(gap,losses-gains)
  assert.equal(gap,sectors.reduce((a,b)=>a+b))
  for(let i=0;i<3;i++){
    const finish=pair[1][i]/100
    assert.equal(replay(pair,i,finish)[1].done,true)
    assert.equal(replay(pair,i,finish-.01)[1].done,false)
  }
}
console.log('Lap 07: 0.54 s gained in sector 2, 0.12 s lost elsewhere, 0.42 s faster. 131 variations passed.')
