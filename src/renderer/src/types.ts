import type { InjectionLabel } from '../../shared/story'

export type Message = {
  kind: 'you' | 'character' | 'stimulus'
  who: string
  text: string
  shock?: boolean
  streaming?: boolean
  note?: string
  error?: boolean
}

export type Placed = { factId: string; label: InjectionLabel; x: number }
export type Pending = { factId: string; x: number; left: number; top: number }
