/* No. 184: the quadrant hand-gear of No. 183 with the piston at the top of its stroke. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  S[184] = m => S[181].make('quadrant', 0.5)(m);
  S[184].params = S[181].params;
  S[184].note = S[183] ? S[183].note : '';
})();
