/* entry point: runs after fit-stage.js, at the end of <body> */
import { initTooltip } from './tooltip.js';
import { initEvidence } from './evidence.js';
import { initOfficial } from './official.js';
import { initControls } from './controls.js';

initTooltip();
initEvidence();
initOfficial();
initControls();
