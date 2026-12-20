/* entry point: runs after fit-stage.js, at the end of <body> */
import { initTooltip } from './tooltip.js';
import { initEvidence } from './evidence.js';
import { initControls } from './controls.js';

initTooltip();
initEvidence();
initControls();
