'use strict';
(function(){
 class InputAnimation{
  constructor(){this.enabled=false;this.last=0;this.kind='idle';this.hand=0;this.label='';this.labelUntil=0}
  configure(enabled,showLabels=false){this.enabled=!!enabled;this.showLabels=!!showLabels;if(!this.enabled){this.last=0;this.kind='idle'}if(!this.enabled||!this.showLabels){this.label='';this.labelUntil=0}}
  pulse(value,t=performance.now()){const p=typeof value==='string'?{kind:value}:value;const kind=p?.kind;if(!this.enabled||!['key','move','click'].includes(kind))return;if(kind==='key'){this.hand=1-this.hand;this.label=this.showLabels&&typeof p.label==='string'?p.label.slice(0,12):'';this.labelUntil=t+550}this.kind=kind;this.last=t}
  frame(t=performance.now()){if(!this.enabled)return-1;let d=t-this.last;if(!this.last||d>650)return 0;if(this.kind==='key')return d<150?1+this.hand:0;if(this.kind==='click')return d<200?5:3;return d<170?4:3}
  keyLabel(t=performance.now()){if(t>=this.labelUntil){this.label='';return ''}return this.enabled&&this.showLabels?this.label:''}
 }
 if(typeof module!=='undefined')module.exports=InputAnimation;else window.InputAnimation=InputAnimation;
})();
