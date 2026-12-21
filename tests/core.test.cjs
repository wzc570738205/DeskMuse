const test=require('node:test'),assert=require('node:assert/strict');
const {sanitize,gazeIndex,dataImage}=require('../core.cjs');
test('settings clamps and rejects unsupported assets',()=>{const r=sanitize({size:3000,opacity:1,pose:'bad',outfit:'bad',custom:[{id:'bad',image:'javascript:alert(1)'}]});assert.equal(r.size,520);assert.equal(r.opacity,30);assert.equal(r.pose,'stand');assert.equal(r.outfit,'cream');assert.equal(r.custom.length,0)});
test('all cardinal pointer directions',()=>{assert.equal(gazeIndex(0,-10),0);assert.equal(gazeIndex(10,0),4);assert.equal(gazeIndex(0,10),8);assert.equal(gazeIndex(-10,0),12)});
test('image payload is validated and decoded',()=>{assert.equal(dataImage('data:image/png;base64,YQ==').bytes.toString(),'a');assert.throws(()=>dataImage('data:text/html;base64,YQ=='))});
test('valid custom pose persists',()=>{const r=sanitize({pose:'custom-a',custom:[{id:'custom-a',kind:'pose',name:'坐姿',image:'data:image/png;base64,YQ=='}]});assert.equal(r.pose,'custom-a');assert.equal(r.custom[0].name,'坐姿')});
