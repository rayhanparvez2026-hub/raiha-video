#!/usr/bin/env bash
# switch Video.tsx to the authored scenes (pro mode)
sed -i "s#import { AUTO_SCENES as SCENES } from './auto';#import { SCENES } from './scenes';#" src/Video.tsx
# never crash on a bad interpolate range in authored scenes
sed -i "s#import { interpolate, spring, useCurrentFrame } from 'remotion';#import { spring, useCurrentFrame } from 'remotion';\nimport { interpolate } from './safe';#" src/scenes.tsx
