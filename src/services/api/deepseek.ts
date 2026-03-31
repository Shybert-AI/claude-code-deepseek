import OpenAI from 'openai'

export interface DeepSeekMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface DeepSeekCompletionOptions {
  model: string
  messages: DeepSeekMessage[]
  stream?: boolean
  max_tokens?: number
  temperature?: number
  top_p?: number
}

export class DeepSeekClient {
  private client: OpenAI

  constructor(apiKey: string, baseURL: string = 'https://api.deepseek.com') {
    this.client = new OpenAI({
      apiKey,
      baseURL,
    })
  }

  async createCompletion(options: DeepSeekCompletionOptions): Promise<{
    content: string
    usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
  }> {
    const response = await this.client.chat.completions.create({
      model: options.model,
      messages: options.messages as any,
      stream: options.stream ?? false,
      max_tokens: options.max_tokens,
      temperature: options.temperature,
      top_p: options.top_p,
    })

    const message = response.choices[0]?.message
    return {
      content: message?.content || '',
      usage: {
        prompt_tokens: response.usage?.prompt_tokens || 0,
        completion_tokens: response.usage?.completion_tokens || 0,
        total_tokens: response.usage?.total_tokens || 0,
      },
    }
  }

  async *createStreamingCompletion(
    options: DeepSeekCompletionOptions
  ): AsyncGenerator<{
    content: string
    delta: string
    finish_reason: string | null
  }> {
    const stream = await this.client.chat.completions.create({
      model: options.model,
      messages: options.messages as any,
      stream: true,
      max_tokens: options.max_tokens,
      temperature: options.temperature,
      top_p: options.top_p,
    })

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta
      yield {
        content: delta?.content || '',
        delta: delta?.content || '',
        finish_reason: chunk.choices[0]?.finish_reason || null,
      }
    }
  }
}

export function getDeepSeekApiKey(): string | null {
  return process.env.DEEPSEEK_API_KEY || null
}

export function isDeepSeekEnabled(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY)
}

export function getDeepSeekBaseURL(): string {
  return process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'
}

export function getDeepSeekModel(): string {
  return process.env.DEEPSEEK_MODEL || 'deepseek-chat'
}

export function mapToDeepSeekModel(model: string): string {
  const modelMap: Record<string, string> = {
    'claude-opus-4-6': 'deepseek-opus',
    'claude-opus-4-5': 'deepseek-opus',
    'claude-opus-4': 'deepseek-opus',
    'claude-sonnet-4-6': 'deepseek-sonnet',
    'claude-sonnet-4-5': 'deepseek-sonnet',
    'claude-sonnet-4': 'deepseek-sonnet',
    'claude-sonnet-3-5': 'deepseek-sonnet',
    'claude-haiku-4-5': 'deepseek-chat',
    'claude-haiku-4': 'deepseek-chat',
    'claude-haiku-3-5': 'deepseek-chat',
    'claude-haiku-3': 'deepseek-chat',
    opus: 'deepseek-opus',
    sonnet: 'deepseek-sonnet',
    haiku: 'deepseek-chat',
  }

  const normalized = model.toLowerCase()
  return modelMap[normalized] || getDeepSeekModel()
}
