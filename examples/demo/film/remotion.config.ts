import { Config } from '@remotion/cli/config';

const browser = process.env.REMOTION_BROWSER;
if (browser) Config.setBrowserExecutable(browser);
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setColorSpace('bt709');
Config.setDelayRenderTimeoutInMilliseconds(120000);
Config.setOverwriteOutput(true);
