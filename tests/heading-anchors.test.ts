import { describe, expect, test } from 'bun:test'
import { buildHeadingAnchors } from '../src/lib/heading-anchors'

/**
 * Воспроизводимый тест якорей оглавления.
 * Запуск: bun test tests/heading-anchors.test.ts
 * Покрывает находку аудита: коллизия «Тест»/«Тест»/«Тест-1»
 * и пустой id у заголовка из одного эмодзи.
 */

const idsOf = (md: string): string[] =>
  buildHeadingAnchors(md).map((h) => h.id)

describe('buildHeadingAnchors', () => {
  test('«Тест» / «Тест» / «Тест-1»: якоря уникальны, коллизии нет', () => {
    const md = '## Тест\n\n## Тест\n\n## Тест-1\n'
    const ids = idsOf(md)
    // раньше второй «Тест» и «Тест-1» получали один и тот же якорь «тест-1»
    expect(ids).toEqual(['тест', 'тест-1', 'тест-1-1'])
    expect(new Set(ids).size).toBe(3)
  })

  test('заголовок из одного эмодзи получает непустой якорь', () => {
    const md = '## 🚀\n\n## ✨\n'
    const ids = idsOf(md)
    expect(ids.every((id) => id.length > 0)).toBe(true)
    expect(new Set(ids).size).toBe(2)
  })

  test('без коллизий натуральные якоря сохраняются', () => {
    const md = '## Быстрый старт\n\n### Установка\n\n## Тест-1\n'
    expect(idsOf(md)).toEqual(['быстрый-старт', 'установка', 'тест-1'])
  })

  test('заголовки внутри код-блоков не получают якорей', () => {
    const md = '## Раздел\n\n```markdown\n## Не заголовок\n```\n\n## Раздел\n'
    expect(idsOf(md)).toEqual(['раздел', 'раздел-1'])
  })

  test('эмодзи-якорь не конфликтует с настоящим заголовком «Раздел 1»', () => {
    const md = '## 🚀\n\n## Раздел 1\n'
    const ids = idsOf(md)
    expect(ids.every((id) => id.length > 0)).toBe(true)
    expect(new Set(ids).size).toBe(2)
  })

  test('70 одинаковых заголовков: все якоря уникальны и непусты', () => {
    const md = Array.from({ length: 70 }, () => '## Повтор').join('\n\n')
    const ids = idsOf(md)
    expect(ids.length).toBe(70)
    expect(new Set(ids).size).toBe(70)
    expect(ids.every((id) => id.length > 0)).toBe(true)
  })
})
