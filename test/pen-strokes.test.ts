import test from 'node:test';
import assert from 'node:assert/strict';
import type {StrokeObject} from '../src/db/schema';
import {penOutline,persistentObjects,laserOpacity} from '../src/lib/pen-strokes';
test('pressure handwriting and brush tapers produce finite outlines without altering editable points',()=>{
  const stroke:StrokeObject={id:'ink',kind:'stroke',tool:'pen',color:'#123456',width:12,points:[{x:10,y:10,p:.2},{x:30,y:35,p:.8},{x:70,y:30,p:.4}]};
  const before=JSON.stringify(stroke.points);
  for(const brush of ['normal','pencil','chinese','paint','crayon'] as const){const outline=penOutline({...stroke,brush});assert.ok(outline.length>4);assert.ok(outline.every(point=>point.every(Number.isFinite)));}
  assert.equal(JSON.stringify(stroke.points),before);
  assert.ok(penOutline({...stroke,points:[{x:1,y:1,p:.5}]}).length>4);
});
test('laser drafts stay steady and each stroke blinks from its own release time',()=>{
  const draft:StrokeObject={id:'laser',kind:'stroke',tool:'laser',color:'#ff244b',width:5,points:[{x:1,y:2}]};
  assert.equal(laserOpacity(draft, 300), 1);
  assert.equal(laserOpacity(draft, 8300), 1);

  const laser = {...draft, laserCreatedAt: 8300, laserExpiresAt: 14300};
  assert.equal(laserOpacity(laser, 8300), 1);
  assert.equal(laserOpacity(laser, 8899), 1);
  assert.equal(laserOpacity(laser, 8900), 0.04);
  assert.equal(laserOpacity({...laser, laserCreatedAt: 8900}, 8900), 1);
  assert.equal(laserOpacity(laser, 9300), 1);
  assert.equal(laserOpacity(laser, 8900, true), 1);
  assert.equal(laserOpacity(laser, 13800, true), 0.5);
  assert.equal(laserOpacity(laser, 14300), 0);
  const pen={...laser,id:'pen',tool:'pen' as const};assert.deepEqual(persistentObjects([laser,pen]),[pen]);
});

test('changing an editable stroke width invalidates its cached outline',()=>{
 const stroke:StrokeObject={id:'paint',kind:'stroke',tool:'pen',brush:'paint',color:'#123456',width:4,points:[{x:10,y:10},{x:60,y:10}]};
 const small=penOutline(stroke);stroke.width=20;const large=penOutline(stroke);assert.notDeepEqual(small,large);assert.ok(Math.max(...large.map(p=>p[1]))>Math.max(...small.map(p=>p[1])));
});
