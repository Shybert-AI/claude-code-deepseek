export type ApiProvider = 'anthropic' | 'deepseek'

export function getApiProvider(): ApiProvider {
  if (process.env.DEEPSEEK_API_KEY) {
    return 'deepseek'
  }
  return 'anthropic'
}

export function isDeepSeekProvider(): boolean {
  return getApiProvider() === 'deepseek'
}

export function isAnthropicProvider(): boolean {
  return getApiProvider() === 'anthropic'
}
