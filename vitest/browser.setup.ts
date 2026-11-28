import { beforeEach } from 'vite-plus/test';
import { mouse } from './utils/browser';

// The pointer stays where the previous test left it and Chromium sends mouseenter to whatever renders under it
// (pausing autoplay, opening hover popups); park it bottom-right.
beforeEach(() => mouse('move', document.documentElement.clientWidth - 2, document.documentElement.clientHeight - 2));
