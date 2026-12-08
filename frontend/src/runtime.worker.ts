import { evaluate } from './runtime'

self.onmessage = async ({data}:MessageEvent<string>) => {
  try { self.postMessage(await evaluate(data)) }
  catch (error) { self.postMessage({output:[], error:String(error)}) }
}
