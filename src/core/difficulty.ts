import type { MediaType, Tier } from '@/types'

export type DistractorStrategy = 'cross' | 'mixed' | 'same'

interface TierConfig {
  /** 难度名语言包 key（渲染处 t(cfg.labelKey)，core 不依赖 i18n，015 §6.2） */
  labelKey: string
  /** 选项数量 */
  optionCount: number
  /** 干扰项策略：cross 跨科（易）/ mixed 含同科 / same 同科为主（难） */
  distractor: DistractorStrategy
  /** 看图限时（秒），undefined 为不限时 */
  timeLimitSec?: number
  /**
   * 听音限时（秒）；缺省回退 timeLimitSec。
   * 录音不裁剪、允许重听，且计时从音频真正开播算起，所以听音比看图给得宽松。
   */
  timeLimitSecAudio?: number
  /**
   * 隐藏选项的时长（秒）。2026-10-25 起**五档全部显式**（不再依赖"限时 1/3"的隐式规则，
   * 否则 L2≈6.7s / L3=5s / L4·L5≈3.3s 这些值既不好记也说不清）：
   * L1–L3 = 前 5s；L4 = 前 2s（限时 12s）；L5 = 前 2s（限时 10s）。
   * 缺省值仍按 pacing.OPTION_REVEAL_RATIO 兜底（仅防配置遗漏，正常不会走到）。
   */
  optionRevealSec?: number
  /**
   * 允许的物种常见度档位（省级档位表 **10 等分**制：1 最常见 → 10 最罕见，每档 ≈ 该地鸟种 10%）。
   *
   * **设计原则（2026-10-30 用户定稿，docs/097）**：档位覆盖**单调扩展**——
   *   L1 取该地鸟种最常见 **70%**（[1-7]）、L2/L3 取 **80%**（[1-8]）、L4/L5 取 **90%**（[1-9]）、
   *   L6/L7/L8 取满 **100%**（[1-10]）。
   * 高难度来自**同科近缘干扰项 + 限时等限制条件**，不靠稀有度难倒做题人：
   * 稀有鸟数据少，把题池限制在稀有鸟只会让题目别扭；限时逼出高度专注 → 快速判断，
   * 做错进错题本回顾 → 最终目的是快速认鸟。
   * L1 比例放宽到 70% 的原因：L1 的用户未必是观鸟新手，也可能是本站新手（老观鸟人热身）。
   *
   * ⚠️ 全局 commonness（ALL/洲模式，无地区档位表时）仍是 1–5 的全球信号分档——
   * 1–5 ⊆ [1-7]，故 ALL/洲模式自动取满（难度全靠形式参数，与设计原则一致）。
   */
  commonness: number[]
  /**
   * 每次取材最多可选的素材数（分档取材，011 §8）：
   * L1 只用首选（标准照）；高档位在上限内随机，制造"多样姿态/环境"的难度梯度。
   * 不足时按实际数量；素材数组缺省时回退到单张 image/audio。
   */
  mediaPoolSize: number
}

export const TIERS: Record<Tier, TierConfig> = {
  1: {
    labelKey: 'difficulty.l1.label',
    optionCount: 3,
    distractor: 'cross',
    timeLimitSec: 25,
    timeLimitSecAudio: 30,
    optionRevealSec: 5,
    commonness: [1, 2, 3, 4, 5, 6, 7], // 097 十档制：最常见 70%
    mediaPoolSize: 1,
  },
  2: {
    labelKey: 'difficulty.l2.label',
    optionCount: 4,
    distractor: 'mixed',
    timeLimitSec: 20,
    timeLimitSecAudio: 28,
    optionRevealSec: 5,
    commonness: [1, 2, 3, 4, 5, 6, 7, 8], // 097 十档制：80%
    mediaPoolSize: 3,
  },
  3: {
    labelKey: 'difficulty.l3.label',
    optionCount: 4,
    distractor: 'same',
    timeLimitSec: 15,
    timeLimitSecAudio: 25,
    optionRevealSec: 5,
    commonness: [1, 2, 3, 4, 5, 6, 7, 8], // 097 十档制：80%（与 L2 同覆盖，难度靠同科干扰+限时）
    mediaPoolSize: 3,
  },
  4: {
    labelKey: 'difficulty.l4.label',
    optionCount: 6,
    distractor: 'same',
    timeLimitSec: 12,
    timeLimitSecAudio: 22,
    optionRevealSec: 2,
    commonness: [1, 2, 3, 4, 5, 6, 7, 8, 9], // 097 十档制：90%
    mediaPoolSize: 5,
  },
  5: {
    labelKey: 'difficulty.l5.label',
    optionCount: 6,
    distractor: 'same',
    timeLimitSec: 10,
    timeLimitSecAudio: 20,
    optionRevealSec: 2,
    commonness: [1, 2, 3, 4, 5, 6, 7, 8, 9], // 097 十档制：90%（与 L4 同覆盖，难度靠 10s 限时+环境音）
    mediaPoolSize: 5,
  },
  /**
   * L6 半鸟人（docs/081 §7；README「计划中的题型」；2026-10-24 用户定：**就是难度第六档**，
   * 与 L1–L5 同列，不做独立题型）。模式是「名字 → 图/音」（引擎走 buildNameQuestions，
   * 选项数/限时按题型取 L6_TIERS），本条目供档位按钮/状态栏/结果页标签与类型完备；
   * 其余字段是"代表值"。
   * 097（2026-10-30 十档制）：commonness **取满 [1-10]**——L6 引擎本就不按常见度筛，
   * 介绍页计数标「该地鸟种×100%」。
   */
  6: {
    labelKey: 'difficulty.l6.label',
    optionCount: 6, // 代表值同步 L6_TIERS（看图 6）
    distractor: 'same',
    timeLimitSec: 15, // 代表值取看图档；听音 20s 见 L6_TIERS.audio
    commonness: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], // 097 十档制：取满 100%
    mediaPoolSize: 1,
  },
}

/**
 * 按题型的限时：听音取 timeLimitSecAudio（缺省回退看图值）。
 * L6 的限时由 L6_TIERS 配置。
 */
export function timeLimitFor(cfg: TierConfig, type: MediaType): number | undefined {
  return type === 'audio' ? (cfg.timeLimitSecAudio ?? cfg.timeLimitSec) : cfg.timeLimitSec
}

/** L6 的选项是照片或录音，优先取同科鸟种。 */
export const L6_TIERS = {
  image: { optionCount: 6, timeLimitSec: 15 },
  audio: { optionCount: 4, timeLimitSec: 20 },
} satisfies Record<MediaType, { optionCount: number; timeLimitSec: number }>
