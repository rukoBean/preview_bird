import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readChecklists } from './checklists.mjs'

const dataRoot = fileURLToPath(new URL('../../data/', import.meta.url))
const snapshot = join(dataRoot, 'shijiu.json')
const checklistRoot = join(dataRoot, 'checklists')
const moduleId = 'virtual:shijiu-catalog'

export function catalogPlugin() {
  return {
    name: 'shijiu-catalog',
    resolveId(id) {
      if (id === moduleId) return '\0' + moduleId
    },
    load(id) {
      if (id !== '\0' + moduleId) return
      this.addWatchFile(snapshot)
      const cached = JSON.parse(readFileSync(snapshot, 'utf8'))
      const species = [...cached.catalog, ...cached.distractors]
      const profiles = new Map(species.map((bird) => [bird.id, bird]))
      const checklist = readChecklists(checklistRoot, species, (file) => this.addWatchFile(file))
      const catalog = [...checklist.values()].map((row) => {
        const profile = profiles.get(row.id)
        return {
          playableImage: false, playableAudio: false, images: [], audios: [], image: null, audio: null,
          commonness: 0, habit: '', desc: '', location: '', habitat: '',
          description: profile?.desc ?? '', habits: profile?.habit ?? '',
          ...row, ...profile, years: row.years, csvNames: [...row.csvNames],
        }
      })
      const distractors = species.filter((bird) => !checklist.has(bird.id) && !bird.quizExcluded)
      return `export default ${JSON.stringify({ catalog, distractors })}`
    },
    handleHotUpdate(ctx) {
      if (ctx.file !== snapshot && !['24.csv', '25.csv', '26.csv'].some((name) => ctx.file === join(checklistRoot, name))) return
      const module = ctx.server.moduleGraph.getModuleById('\0' + moduleId)
      if (module) return [module]
    },
  }
}
