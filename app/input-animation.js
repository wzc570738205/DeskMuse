'use strict';
(function(){
 class InputAnimation{
  constructor(){this.enabled=false;this.reset()}
  reset(){this.keyAt=-Infinity;this.moveAt=-Infinity;this.clickAt=-Infinity;this.hand=0;this.label='';this.labelUntil=0}
  configure(enabled,showLabels=false){const on=!!enabled;if(this.enabled&&!on)this.reset();this.enabled=on;this.showLabels=!!showLabels;if(!on||!this.showLabels){this.label='';this.labelUntil=0}}
  pulse(value,t=performance.now()){const p=typeof value==='string'?{kind:value}:value;const kind=p?.kind;if(!this.enabled)return;if(kind==='key'){this.hand=1-this.hand;this.keyAt=t;this.label=this.showLabels&&typeof p.label==='string'?p.label.slice(0,12):'';this.labelUntil=t+550}else if(kind==='click')this.clickAt=t;else if(kind==='move')this.moveAt=t}
  frame(t=performance.now()){if(!this.enabled)return -1;if(t-this.clickAt<135)return 5;if(t-this.keyAt<120)return 1+this.hand;if(t-this.moveAt<170)return 4;if(t-this.moveAt<330||t-this.clickAt<330)return 3;return 0}
  keyLabel(t=performance.now()){if(t>=this.labelUntil){this.label='';return ''}return this.enabled&&this.showLabels?this.label:''}
 }
 if(typeof module!=='undefined')module.exports=InputAnimation;else window.InputAnimation=InputAnimation;
})();
