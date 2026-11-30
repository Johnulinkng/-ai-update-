import markup from './index.html?raw';
import runtime from './desksprite.js?raw';
import controller from './room.js?raw';
import license from './LICENSE.txt?raw';

// A sandboxed frame has an opaque origin. Bundle the local runtime with the
// document so it does not depend on additional frame-level resource requests.
export const roomDocument = markup.replace('</body>', () => (
  `<!--\n${license}\n--><script>${runtime}</script><script>${controller}</script></body>`
));
