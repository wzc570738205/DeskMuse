'use strict';
// Only pulse labels are accepted; no event payload or input history. Used by both views.
(function(){
 class InputAnimation{
  constructor(){this.enabled=false;this.last=0;this.kind='idle';this.hand=0;this.total=0;this.hookStatus='off'}
  configure(enabled){this.enabled=!!enabled;if(!this.enabled){this.last=0;this.kind='idle';this.total=0}}
  pulse(kind,t=performance.now()){if(!this.enabled||!['key','move','click'].includes(kind))return;if(kind==='key')this.hand=1-this.hand;this.kind=kind;this.last=t;this.total++}
  frame(t=performance.now()){if(!this.enabled)return-1;let d=t-this.last;if(!this.last||d>650)return 0;if(this.kind==='key')return d<150?1+this.hand:0;if(this.kind==='click')return d<200?5:3;return d<170?4:3}
 }
 if(typeof module!=='undefined')module.exports=InputAnimation;else window.InputAnimation=InputAnimation;
})();
