import test from 'node:test';
import assert from 'node:assert/strict';
import {C,MAX_SPEED,relativity,circularSpeed,circularAltitude,orbitalPeriod,newClock,advance} from '../dist/physics.mjs';
const near=(actual,expected,relative=1e-12)=>assert.ok(Math.abs(actual-expected)<=relative*Math.max(Math.abs(expected),1e-30),`${actual} != ${expected}`);
test('known Lorentz factors and proper times',()=>{
  near(relativity(C*.6).gamma,1.25);near(relativity(C*.8).rate,.6);near(relativity(C*.99).gamma,7.088812050083354);
  const clock=newClock();advance(clock,100,C*.8);near(clock.proper,60);near(clock.lag,40);
});
test('tiny ordinary-speed deficits survive floating-point cancellation',()=>{
  const f=relativity(5/3.6);assert.ok(f.deficit>0);near(f.deficit,(5/3.6/C)**2/2);
  const clock=newClock();advance(clock,3600,50/3.6);near(clock.lag,3.863368250189644e-12,1e-9);
});
test('speed history is integrated without retroactively changing clocks',()=>{
  const clock=newClock();advance(clock,10,0);advance(clock,10,C*.8);near(clock.reference,20);near(clock.proper,16);near(clock.lag,4);
});
test('all massive boundaries reject invalid inputs and stay finite near c',()=>{
  for(const speed of [C,C+1,Infinity,NaN,-1])assert.throws(()=>relativity(speed),RangeError);
  assert.ok(MAX_SPEED<C);const f=relativity(MAX_SPEED);assert.ok(Number.isFinite(f.gamma));assert.ok(f.rate>0);assert.ok(f.rate<.001);
  let previous=0;for(const beta of [0,.1,.5,.9,.99,.999,.9999,MAX_SPEED/C]){const value=relativity(C*beta).deficit;assert.ok(value>=previous);previous=value;}
});
test('circular orbit inverses, altitude constraints and period',()=>{
  for(const altitude of [160,400,20200,35786,100000])near(circularAltitude(circularSpeed(altitude)),altitude,1e-11);
  assert.ok(circularSpeed(400)>7600&&circularSpeed(400)<7800);assert.ok(orbitalPeriod(400)>5400&&orbitalPeriod(400)<5700);
});
test('null path never evaluates a massive Lorentz factor at c or erases history',()=>{
  const clock=newClock();advance(clock,10,C*.8);const previousProper=clock.proper,previousLag=clock.lag;
  advance(clock,30,C,true);near(clock.reference,40);near(clock.nullElapsed,30);near(clock.proper,previousProper);near(clock.lag,previousLag);
});
