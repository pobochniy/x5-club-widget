/**
 * Виджет «Х5 Клуба» как плагин DSH: обёртка `defineMod` над адаптированным
 * hooks-модулем. Порядок монтирования в патче профиля: мост
 * (claude-code-mods), затем этот мод, затем веб-полоса (client-ui-claude-code-mods).
 *
 * Импорты — абсолютными file URL в исходники checkout DSH: Experimental-пакеты
 * не объявлены зависимостями профиля, а мост внутри себя резолвит свои
 * зависимости из node_modules checkout.
 */
import { defineMod } from 'file:///Users/viktorpobochniy/deepseek-harness/packages/experimental/claude-code-mods/src/index.ts'
import { register } from './register.ts'

export default defineMod({
  name: 'x5-grechka-widget',
  version: '0.1.0',
  root: import.meta.dirname,
  register,
})