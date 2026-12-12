// Runs every tests/*.test.js with node --test. The file list is built here
// because cmd.exe does not expand globs and Node 20's --test does not either.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const files=readdirSync('tests').filter(name=>name.endsWith('.test.js')).sort().map(name=>`tests/${name}`)
const {status}=spawnSync(process.execPath,['--test',...process.argv.slice(2),...files],{stdio:'inherit'})
process.exit(status??1)
