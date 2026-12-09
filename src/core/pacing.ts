/** 答题节奏：限时题前 1/3 时间隐藏选项，让用户先聚焦图像/音频（见 006 D1） */

/** 选项显示前所占限时的比例 */
const OPTION_REVEAL_RATIO = 1 / 3

/**
 * 距离选项显示还剩几秒（向上取整，供倒计时文案）；不隐藏时返回 null。
 */
export function secondsUntilReveal(
  timeLimitSec: number | undefined,
  timeLeftSec: number | null,
  revealSec?: number,
): number | null {
  if (!timeLimitSec) return null
  const left = timeLeftSec ?? timeLimitSec
  const hideFor = revealSec ?? timeLimitSec * OPTION_REVEAL_RATIO
  const elapsed = timeLimitSec - left
  if (elapsed >= hideFor) return null
  return Math.max(1, Math.ceil(hideFor - elapsed))
}
