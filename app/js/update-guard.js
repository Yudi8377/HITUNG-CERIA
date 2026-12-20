/* Keep one pending update while a question or Kabi narration is active. */
(function(root){'use strict';let pending=null;
const busy=()=>root.HC_GAME?.state?.screen==='scr-play'||Boolean(root.HCKabiGuide?.isSpeaking());
root.__hcDeferReload=resume=>{if(!busy())return false;pending=resume;return true;};
root.HCUpdateGuard={flush(){if(busy()||!pending)return false;const resume=pending;pending=null;resume();return true;}};
})(window);
