import { defineConfig } from "@playwright/test";
const executablePath=process.env.LAB_TEST_CHROMIUM;
export default defineConfig({
  testDir:"./tests/browser",workers:1,fullyParallel:false,retries:0,
  timeout:20000,reporter:[["list"],["json",{outputFile:"test-results/browser-results.json"}]],
  use:{browserName:"chromium",headless:true,viewport:{width:1280,height:850},serviceWorkers:"block",
    ...(executablePath?{launchOptions:{executablePath}}:{})}
});
