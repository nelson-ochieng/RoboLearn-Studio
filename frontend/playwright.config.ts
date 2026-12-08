import {defineConfig} from '@playwright/test'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const python=process.env.ROBO_TEST_PYTHON || 'python'
const database=join(mkdtempSync(join(tmpdir(),'robo-e2e-')),'e2e.db').replaceAll('\\','/')
export default defineConfig({
  testDir:'./e2e',
  workers:1,
  use:{baseURL:'http://127.0.0.1:8123',acceptDownloads:true,
    launchOptions:{executablePath:process.env.ROBO_TEST_CHROMIUM}},
  webServer:{
    command:`"${python}" -m uvicorn robo.main:app --host 127.0.0.1 --port 8123`,
    cwd:resolve('../backend'),
    env:{DATABASE_URL:'sqlite:///'+database},
    url:'http://127.0.0.1:8123/api/health',
  },
})
