import {spawnSync} from 'node:child_process';

// vinext writes Next-compatible route declarations into .next/types. Restore
// Next's own declarations after this build so local Next tooling stays usable.
const build=spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{stdio:'inherit',env:process.env});
const types=spawnSync(process.execPath,['node_modules/next/dist/bin/next','typegen'],{stdio:'inherit',env:process.env});
process.exit(build.status||types.status||0);
