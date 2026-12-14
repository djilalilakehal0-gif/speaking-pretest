import {Composition} from 'remotion';
import {DzFoodAd, TOTAL} from './DzFoodAd';

export const Root = () => (
  <Composition id="DzFoodAd" component={DzFoodAd} durationInFrames={TOTAL} fps={60} width={1920} height={1080} />
);
