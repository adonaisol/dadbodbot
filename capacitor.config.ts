import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.dadbodbot.app',
  appName: 'DadBodBot',
  webDir: 'out/renderer',
  android: {
    allowMixedContent: true
  }
}

export default config
