import {Config} from '@remotion/cli/config';
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setConcurrency(4);
// Use the machine's preinstalled Chromium when present (offline/sandboxed render hosts)
import fs from 'node:fs';
const localChrome = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
if (fs.existsSync(localChrome)) {
  Config.setBrowserExecutable(localChrome);
  Config.setChromeMode('chrome-for-testing');
}
