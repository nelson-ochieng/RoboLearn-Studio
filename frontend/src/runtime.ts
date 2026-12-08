import { getQuickJS } from 'quickjs-emscripten'

export async function evaluate(source:string) {
  if (source.length > 100_000) throw new Error('Source exceeds 100,000 characters')
  const quickjs = await getQuickJS()
  const runtime = quickjs.newRuntime()
  runtime.setMemoryLimit(16 * 1024 * 1024)
  runtime.setMaxStackSize(256 * 1024)
  const deadline = Date.now() + 700
  runtime.setInterruptHandler(() => Date.now() > deadline)
  const context = runtime.newContext()
  const output:string[] = []
  try {
    const printer = context.newFunction('print', (...args) => {
      if (output.length < 100) output.push(args.map(handle => context.getString(handle).slice(0, 1000)).join(' ').slice(0, 2000))
    })
    context.setProp(context.global, 'print', printer)
    printer.dispose()
    const result = context.evalCode('const console = Object.freeze({log: print});\n' + source, 'exercise.js')
    if (result.error) {
      const message = String(context.getString(result.error)).slice(0, 2000)
      result.error.dispose()
      return {output, error:message}
    }
    result.value.dispose()
    return {output, error:''}
  } finally {
    context.dispose()
    runtime.dispose()
  }
}
