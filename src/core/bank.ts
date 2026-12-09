import type { MediaAsset } from '@/types'

export interface BankSpecies {
  id: string
  nameZh: string
  nameSci: string
  family: string
  commonness: number
  quizExcluded?: boolean
  playableImage: boolean
  playableAudio: boolean
  desc: string
  location: string
  habit: string
  images: MediaAsset[]
  audios: MediaAsset[]
  image: null
  audio: null
}
