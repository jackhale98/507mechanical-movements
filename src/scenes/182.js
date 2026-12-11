/* No. 182: the diagonal catch hand-gear of No. 181 with the piston at the top of its stroke, about to descend. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // the same movement as No. 181 (built there), shown from the moment the piston reaches the top: the lower handle has just been struck
  // and caught, the upper handle let go and opened; going down, the tappet will strike the upper handle and throw both back
  S[182] = m => S[181].make('catch', 0.5)(m);
  S[182].params = S[181].params;
  S[182].note = S[181].note;
})();
