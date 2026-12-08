import type { ShellApi } from '../../shared/shell'

declare global {
  interface Window {
    speculum?: ShellApi
  }
}

export {}
