// Resumen por requisito ([x.y]) a partir de qa/report/results.json
import fs from 'node:fs'
const r = JSON.parse(fs.readFileSync(new URL('./report/results.json', import.meta.url)))
const by = new Map()
const walk = (s) => {
  for (const spec of s.specs ?? []) for (const t of spec.tests) {
    const id = (spec.title.match(/\[(\d+\.\d+)\]/) ?? [])[1] ?? '?'
    // una prueba sin ejecuciones o con todas sus ejecuciones omitidas por error NO cuenta como aprobada;
    // solo se acepta 'skipped' cuando el propio test decidió omitirse (anotación skip del proyecto)
    const ranOk = t.results.length > 0 && t.results.every((x) => x.status === 'passed' || x.status === 'skipped')
    const intentionalSkip = t.annotations?.some((a) => a.type === 'skip') && t.results.length > 0
    const ok = ranOk || intentionalSkip
    const e = by.get(id) ?? { pass: 0, fail: 0 }
    ok ? e.pass++ : e.fail++
    by.set(id, e)
  }
  for (const c of s.suites ?? []) walk(c)
}
r.suites.forEach(walk)
const ids = [...by.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
let p = 0, f = 0
for (const id of ids) {
  const e = by.get(id); p += e.pass; f += e.fail
  console.log(`${e.fail ? '✗' : '✓'} [${id}]  ${e.pass} ok  ${e.fail} fallan`)
}
if (r.stats.expected + r.stats.unexpected + r.stats.flaky === 0) console.log('⚠ NINGUNA prueba se ejecutó: revisa el webServer / la configuración')
console.log(`\n${ids.filter((i) => !by.get(i).fail).length}/${ids.length} requisitos verdes · ${p} ok · ${f} fallan`)
