/* No. 183: hand-gear with two quadrants in place of the diagonal catch of No. 181: each handle, when shut, is held by the other's quadrant (piston ascending). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // built with No. 181's movement; the catch is replaced by a quadrant and a toe on each handle's boss (see the comment there)
  S[183] = m => S[181].make('quadrant', 0)(m);
  S[183].params = S[181].params;
  S[183].note = 'Brown draws each handle close to the tappet about to strike it; here each handle’s finger crosses the tappet’s path near the end of the stroke it ends. Each quadrant’s arc is struck from its own shaft, so it slides under the other handle’s toe without moving it, and lets it go exactly as the struck handle is shut.';
})();
