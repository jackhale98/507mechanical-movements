/* No. 218: wool-comb roller motion, the notch wheel: the arm moved by the cam of No. 217 carries the roller's notched wheel by its catch. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // the same movement as No. 217 (built there), seen from the front: the notched wheel F on the roller-shaft H, the arm with the
  // stud A below and the catch G above; the cam wheel is behind, shown dotted with its groove and the projection that lifts G
  S[218] = m => S[217].make(218)(m);
  S[218].params = S[217].params;
  S[218].feasible = S[217].feasible;
  S[218].note = 'Brown draws eight notches in F; a catch that falls into the next notch after F has gone on a third of a turn, sliding over plain rim on the way, needs notches a third of a turn apart, so F here has three. The cam behind follows the motion Brown gives (No. 217).';
})();
