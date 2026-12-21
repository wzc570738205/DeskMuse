const test=require('node:test'),assert=require('node:assert/strict');
const {sanitize,gazeIndex,dataImage}=require('../core.cjs');
test('settings clamps and rejects unsupported assets',()=>{const r=sanitize({size:3000,opacity:1,pose:'bad',outfit:'bad',custom:[{id:'bad',image:'javascript:alert(1)'}]});assert.equal(r.size,520);assert.equal(r.opacity,30);assert.equal(r.pose,'stand');assert.equal(r.outfit,'cream');assert.equal(r.custom.length,0)});
test('all cardinal pointer directions',()=>{assert.equal(gazeIndex(0,-10),0);assert.equal(gazeIndex(10,0),4);assert.equal(gazeIndex(0,10),8);assert.equal(gazeIndex(-10,0),12)});
test('image payload is validated and decoded',()=>{assert.equal(dataImage('data:image/png;base64,YQ==').bytes.toString(),'a');assert.throws(()=>dataImage('data:text/html;base64,YQ=='))});
test('valid custom pose persists',()=>{const r=sanitize({pose:'custom-a',custom:[{id:'custom-a',kind:'pose',name:'坐姿',image:'data:image/png;base64,YQ=='}]});assert.equal(r.pose,'custom-a');assert.equal(r.custom[0].name,'坐姿')});

const InputAnimation=require('../app/input-animation.js');
test('input mode ignores unapproved pulses and alternates keyboard/mouse frames',()=>{const a=new InputAnimation();a.pulse('key',1);assert.equal(a.frame(10),-1);a.configure(true);a.pulse('key',10);assert.equal(a.frame(11),2);a.pulse('key',50);assert.equal(a.frame(51),1);a.pulse('move',100);assert.equal(a.frame(101),4);a.pulse('click',150);assert.equal(a.frame(151),5);assert.equal(a.frame(1000),0);a.pulse('raw text',1001);assert.equal(a.frame(1002),0);a.configure(false);assert.equal(a.frame(1003),-1)});
