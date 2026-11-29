// boot.js - entrypoint
import './bus.js';
import { Config } from './config.js';
import { applyWS } from './ws.js';
import { initToolbar } from './ui/toolbar.js';
import { initQuestionsUI } from './ui/questions.js';
import { initCommentsUI } from './ui/comments.js';
import { initOverlayHeader } from './ui/overlayHeader.js';
import { initOverlayPreview } from './ui/overlayPreview.js';
import { initLeaderboards } from './ui/leaderboards.js';
import { initRecentGifts } from './ui/recentGifts.js';
import { initDebug } from './debug.js';

Config.initDefaultsIfEmpty();
const cfg=Config.hydrate();
Config.applyThemeLayout(cfg);
Config.wire();

initToolbar();
initQuestionsUI();
initCommentsUI();
initOverlayHeader();
initOverlayPreview();
initLeaderboards();
initRecentGifts();
initDebug();

applyWS(cfg);

import { on, off, emit } from './bus.js';
export const DashboardSDK = { on, off, emit, getConfig: Config.read, setConfig:(partial)=>{ const c={...Config.read(),...partial}; Config.write(c); emit('config:changed',{config:c}); } };
