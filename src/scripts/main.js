/* entry point: runs after fit-stage.js, at the end of <body> */
import { initEvidence } from './evidence.js';
import { initControls } from './controls.js';

initEvidence();
initControls();
