#!/usr/bin/env bash
# switch Video.tsx to the authored scenes (pro mode)
sed -i "s#import { AUTO_SCENES as SCENES } from './auto';#import { SCENES } from './scenes';#" src/Video.tsx
