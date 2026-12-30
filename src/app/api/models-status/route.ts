import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

const MODEL_FILES = {
  wholeCoconut: 'coconut-whole.glb',
  huskSegments: 'husk-segments.glb',
  innerCoconut: 'coconut-inner.glb',
  cocoPeatBlock: 'coco-peat-block.glb',
} as const;

export const dynamic = 'force-dynamic';

export async function GET() {
  const modelsDir = path.join(process.cwd(), 'public', 'models');
  const available = {
    wholeCoconut: fs.existsSync(path.join(modelsDir, MODEL_FILES.wholeCoconut)),
    huskSegments: fs.existsSync(path.join(modelsDir, MODEL_FILES.huskSegments)),
    innerCoconut: fs.existsSync(path.join(modelsDir, MODEL_FILES.innerCoconut)),
    cocoPeatBlock: fs.existsSync(path.join(modelsDir, MODEL_FILES.cocoPeatBlock)),
  };

  return NextResponse.json({
    available,
    paths: {
      wholeCoconut: `/models/${MODEL_FILES.wholeCoconut}`,
      huskSegments: `/models/${MODEL_FILES.huskSegments}`,
      innerCoconut: `/models/${MODEL_FILES.innerCoconut}`,
      cocoPeatBlock: `/models/${MODEL_FILES.cocoPeatBlock}`,
    },
  });
}
