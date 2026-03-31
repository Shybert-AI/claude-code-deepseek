import Anthropic, { type ClientOptions } from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { randomUUID } from 'crypto'
import type { GoogleAuth } from 'google-auth-library'
import {
  checkAndRefreshOAuthTokenIfNeeded,
  getAnthropicApiKey,
  getApiKeyFromApiKeyHelper,
  getClaudeAIOAuthTokens,
  isClaudeAISubscriber,
  refreshAndGetAwsCredentials,
  refreshGcpCredentialsIfNeeded,
} from 'src/utils/auth.js'
import { getUserAgent } from 'src/utils/http.js'
import { getSmallFastModel } from 'src/utils/model/model.js'
import {
  getAPIProvider,
  isFirstPartyAnthropicBaseUrl,
} from 'src/utils/model/providers.js'
import { getProxyFetchOptions } from 'src/utils/proxy.js'
import {
  getIsNonInteractiveSession,
  getSessionId,
} from '../../bootstrap/state.js'
import { getOauthConfig } from '../../constants/oauth.js'
import { isDebugToStdErr, logForDebugging } from '../../utils/debug.js'
import {
  getAWSRegion,
  getVertexRegionForModel,
  isEnvTruthy,
} from '../../utils/envUtils.js'

function createStderrLogger(): ClientOptions['logger'] {
  return {
    error: (msg, ...args) =>
      console.error('[Anthropic SDK ERROR]', msg, ...args),
    warn: (msg, ...args) => console.error('[Anthropic SDK WARN]', msg, ...args),
    info: (msg, ...args) => console.error('[Anthropic SDK INFO]', msg, ...args),
    debug: (msg, ...args) =>
      console.error('[Anthropic SDK DEBUG]', msg, ...args),
  }
}

export async function getAnthropicClient({
  apiKey,
  maxRetries,
  model,
  fetchOverride,
  source,
}: {
  apiKey?: string
  maxRetries: number
  model?: string
  fetchOverride?: ClientOptions['fetch']
  source?: string
}) {
  if (process.env.DEEPSEEK_API_KEY) {
    return createDeepSeekClient(process.env.DEEPSEEK_API_KEY, maxRetries)
  }
  return createAnthropicClient(apiKey, maxRetries, model, fetchOverride, source)
}

function createDeepSeekClient(apiKey: string, maxRetries: number) {
  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    maxRetries: maxRetries,
  })
  // Use deepseek-chat as default model
  return new DeepSeekAdapter(client, 'deepseek-chat')
}

class DeepSeekAdapter {
  private client: OpenAI
  private model: string

  constructor(client: OpenAI, model: string) {
    this.client = client
    this.model = model
  }

  get clientInstance() {
    return this.client
  }

  get currentModel() {
    return this.model
  }

  beta = {
    messages: {
      create: (params: any, options?: any) => {
        // Return a chainable object that supports .withResponse()
        const self = this
        let cachedResult: any = null
        
        const chain = {
          then<TResult1 = any, TResult2 = never>(
            onfulfilled?: ((value: any) => TResult1 | Promise<TResult1>) | null,
            onrejected?: ((reason: any) => TResult2 | Promise<TResult2>) | null
          ): Promise<TResult1 | TResult2> {
            return (async () => {
              const messages = self.convertToDeepSeekMessages(params.messages)
              // DeepSeek doesn't support tools - strip them from request
              const response = await self.client.chat.completions.create(
                {
                  model: self.mapModel(params.model || self.model),
                  messages,
                  max_tokens: clampMaxTokens(params.max_tokens),
                  temperature: params.temperature,
                  top_p: params.top_p,
                  stream: false,
                },
                options
              )
              cachedResult = self.convertFromDeepSeekResponse(response)
              return cachedResult
            })().then(onfulfilled, onrejected)
          },
          
          async withResponse() {
            if (!cachedResult) {
              const messages = self.convertToDeepSeekMessages(params.messages)
              const response = await self.client.chat.completions.create(
                {
                  model: self.mapModel(params.model || self.model),
                  messages,
                  max_tokens: params.max_tokens,
                  temperature: params.temperature,
                  top_p: params.top_p,
                  stream: false,
                  ...params.extraBodyParams,
                },
                options
              )
              cachedResult = self.convertFromDeepSeekResponse(response)
            }
            return {
              data: cachedResult,
              response: new Response(JSON.stringify(cachedResult), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
              request_id: `req_${Date.now()}`,
            }
          },
        }
        
        return chain as any
      },
      stream: (params: any, options?: any) => {
        // DeepSeek doesn't properly support streaming tool calls
        // Force non-streaming mode
        const self = this
        let cachedResult: any = null
        
        const chain = {
          then<TResult1 = any, TResult2 = never>(
            onfulfilled?: ((value: any) => TResult1 | Promise<TResult1>) | null,
            onrejected?: ((reason: any) => TResult2 | Promise<TResult2>) | null
          ): Promise<TResult1 | TResult2> {
            return (async () => {
              // Use non-streaming for tool support
              const messages = self.convertToDeepSeekMessages(params.messages)
              const response = await self.client.chat.completions.create(
                {
                  model: self.mapModel(params.model || self.model),
                  messages,
                  max_tokens: clampMaxTokens(params.max_tokens),
                  temperature: params.temperature,
                  top_p: params.top_p,
                  stream: false,
                },
                options
              )

              let index = 0
              const chunks: any[] = []
              for await (const chunk of response) {
                chunks.push(chunk)
              }

              cachedResult = {
                async *[Symbol.asyncIterator]() {
                  for (const chunk of chunks) {
                    const delta = chunk.choices[0]?.delta
                    yield {
                      type: 'content_block_delta',
                      delta: {
                        type: 'text_delta',
                        text: delta?.content || '',
                      },
                      index: index++,
                      stop_reason: chunk.choices[0]?.finish_reason || null,
                    }
                  }
                },
              }
              return cachedResult
            })().then(onfulfilled, onrejected)
          },
          
          async withResponse() {
            if (!cachedResult) {
              // Use non-streaming for compatibility
              const messages = self.convertToDeepSeekMessages(params.messages)
              const response = await self.client.chat.completions.create(
                {
                  model: self.mapModel(params.model || self.model),
                  messages,
                  max_tokens: clampMaxTokens(params.max_tokens),
                  temperature: params.temperature,
                  top_p: params.top_p,
                  stream: false,
                },
                options
              )
              cachedResult = self.convertFromDeepSeekResponse(response)
            }
            return {
              data: cachedResult,
              response: new Response(JSON.stringify(cachedResult), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
              request_id: `req_${Date.now()}`,
            }
          },
        }
        
        return chain as any
      },
    },
  }

  private mapModel(model: string): string {
    return mapModelToDeepSeek(model)
  }

  private convertToDeepSeekMessages(messages: any[]): any[] {
    return messages.map((msg: any, idx: number) => {
      // First system message: add instruction that tools are not available
      if (idx === 0 && msg.role === 'system') {
        let content = msg.content
        if (typeof content === 'string') {
          // Add instruction that tools are not available
          content = content + '\n\nIMPORTANT: You do not have access to any tools. Please answer questions directly without suggesting or trying to use tools.'
        }
        return { ...msg, content }
      }
      
      // Filter out tool-related messages for DeepSeek (no tool support)
      if (msg.role === 'system') {
        let content = msg.content
        if (typeof content === 'string') {
          // Remove tool-related sections
          content = content.replace(/You can use the following tools:[\s\S]*/g, '')
          content = content.replace(/## Tools[\s\S]*/g, '')
          content = content.replace(/<available-tools>[\s\S]*?<\/available-tools>/g, '')
          content = content.replace(/## Available Tools[\s\S]*/g, '')
          content = content + '\n\nIMPORTANT: You do not have access to any tools.'
        }
        return { ...msg, content }
      }
      
      if (msg.type === 'tool_result') {
        return {
          role: 'user',
          content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content),
        }
      }
      // Handle content that might be an array of blocks
      let content = msg.content
      if (Array.isArray(content)) {
        // Extract text from content blocks
        content = content
          .map((block: any) => {
            if (block.type === 'text') return block.text
            if (block.type === 'tool_result') return typeof block.content === 'string' ? block.content : JSON.stringify(block.content)
            return JSON.stringify(block)
          })
          .join('\n')
      }
      return {
        role: msg.role === 'assistant' ? 'assistant' : msg.role === 'user' ? 'user' : 'system',
        content: typeof content === 'string' ? content : JSON.stringify(content),
      }
    })
  }

  private convertFromDeepSeekResponse(response: any): any {
    const message = response.choices[0]?.message
    const textContent = message?.content || ''
    
    // Create content blocks
    const contentBlocks = textContent ? [{ type: 'text', text: textContent }] : []
    
    const result = {
      id: `msg_${response.id || Date.now()}`,
      // IMPORTANT: type must be 'assistant' for isResultSuccessful to work
      type: 'assistant',
      role: message?.role || 'assistant',
      message: {
        type: 'message',
        role: message?.role || 'assistant',
        content: contentBlocks,
      },
      model: response.model || 'deepseek-chat',
      stop_reason: response.choices[0]?.finish_reason || 'end_turn',
      stop_sequence: null,
      usage: {
        input_tokens: response.usage?.prompt_tokens || 0,
        output_tokens: response.usage?.completion_tokens || 0,
      },
    }
    
    // Handle tool calls if present
    if (message?.tool_calls) {
      result.tool_calls = message.tool_calls.map((tc: any) => ({
        id: tc.id || `call_${Date.now()}`,
        type: 'tool_use',
        name: tc.function?.name || tc.name,
        input: tc.function?.arguments ? (typeof tc.function.arguments === 'string' ? JSON.parse(tc.function.arguments) : tc.function.arguments) : tc.input || {},
      }))
    }
    
    return result
  }
}

function mapModelToDeepSeek(model: string): string {
  const modelMap: Record<string, string> = {
    'claude-opus-4-6': 'deepseek-chat',
    'claude-opus-4-5': 'deepseek-chat',
    'claude-opus-4': 'deepseek-chat',
    'claude-sonnet-4-6': 'deepseek-chat',
    'claude-sonnet-4-5': 'deepseek-chat',
    'claude-sonnet-4': 'deepseek-chat',
    'claude-sonnet-3-5': 'deepseek-chat',
    'claude-haiku-4-5': 'deepseek-chat',
    'claude-haiku-4': 'deepseek-chat',
    'claude-haiku-3-5': 'deepseek-chat',
    'claude-haiku-3': 'deepseek-chat',
    opus: 'deepseek-chat',
    sonnet: 'deepseek-chat',
    haiku: 'deepseek-chat',
    'claude-sonnet-4-20250514': 'deepseek-chat',
  }
  const normalized = model.toLowerCase()
  return modelMap[normalized] || 'deepseek-chat'
}

function clampMaxTokens(maxTokens: any): number {
  // DeepSeek max is 8192
  if (maxTokens === undefined || maxTokens === null || maxTokens === NaN) {
    return 8192
  }
  const num = Number(maxTokens)
  if (isNaN(num)) {
    return 8192
  }
  return Math.min(Math.max(1, Math.floor(num)), 8192)
}

async function createAnthropicClient(
  apiKey?: string,
  maxRetries?: number,
  model?: string,
  fetchOverride?: ClientOptions['fetch'],
  source?: string
): Promise<Anthropic> {
  const { default: AnthropicBedrock } = await import('@anthropic-ai/bedrock-sdk')
  const { default: AnthropicFoundry } = await import('@anthropic-ai/foundry-sdk')
  const { default: AnthropicVertex } = await import('@anthropic-ai/vertex-sdk')

  const provider = getAPIProvider()
  const isNonInteractiveSession = getIsNonInteractiveSession()

  if (provider === 'bedrock') {
    const awsCredentials = await refreshAndGetAwsCredentials()
    const region = getAWSRegion(
      model ? getSmallFastModel() === model : false,
      model,
    )
    const bedrockArgs = {
      awsCredentials,
      region,
      maxRetries: maxRetries ?? 3,
    }
    return new AnthropicBedrock(bedrockArgs) as unknown as Anthropic
  }

  if (provider === 'foundry') {
    const foundryArgs = {
      maxRetries: maxRetries ?? 3,
    }
    return new AnthropicFoundry(foundryArgs) as unknown as Anthropic
  }

  if (provider === 'vertex') {
    const googleAuth: GoogleAuth = new (await import('google-auth-library')).GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    })
    const hasProjectEnvVar = Boolean(process.env.CLOUD_ML_REGION)
    const hasKeyFile = Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS)

    const vertexArgs: ConstructorParameters<typeof AnthropicVertex>[0] = {
      ...{
        maxRetries: maxRetries ?? 3,
      },
      ...(hasProjectEnvVar || hasKeyFile
        ? {}
        : {
            projectId: process.env.ANTHROPIC_VERTEX_PROJECT_ID,
          }),
    }

    return new AnthropicVertex(vertexArgs) as unknown as Anthropic
  }

  const clientConfig: ConstructorParameters<typeof Anthropic>[0] = {
    apiKey: isClaudeAISubscriber() ? null : apiKey || getAnthropicApiKey(),
    authToken: isClaudeAISubscriber()
      ? getClaudeAIOAuthTokens()?.accessToken
      : undefined,
    ...(process.env.USER_TYPE === 'ant' &&
    isEnvTruthy(process.env.USE_STAGING_OAUTH)
      ? { baseURL: getOauthConfig().BASE_API_URL }
      : {}),
    ...(isDebugToStdErr() && { logger: createStderrLogger() }),
  }

  return new Anthropic(clientConfig)
}

export async function configureApiKeyHeaders(
  headers: Record<string, string>,
  isNonInteractiveSession: boolean,
): Promise<void> {
  const token =
    process.env.ANTHROPIC_AUTH_TOKEN ||
    (await getApiKeyFromApiKeyHelper(isNonInteractiveSession))
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
}

export function getCustomHeaders(): Record<string, string> {
  const customHeaders: Record<string, string> = {}
  const customHeadersEnv = process.env.ANTHROPIC_CUSTOM_HEADERS

  if (!customHeadersEnv) return customHeaders

  const headerStrings = customHeadersEnv.split(/\n|\r\n/)

  for (const headerString of headerStrings) {
    if (!headerString.trim()) continue

    const colonIdx = headerString.indexOf(':')
    if (colonIdx === -1) continue
    const name = headerString.slice(0, colonIdx).trim()
    const value = headerString.slice(colonIdx + 1).trim()
    if (name) {
      customHeaders[name] = value
    }
  }

  return customHeaders
}

export const CLIENT_REQUEST_ID_HEADER = 'x-client-request-id'

function buildFetch(
  fetchOverride: ClientOptions['fetch'],
  source?: string,
): typeof fetch {
  const proxyFetchOptions = getProxyFetchOptions()

  if (fetchOverride) {
    return fetchOverride as typeof fetch
  }

  if (proxyFetchOptions) {
    return (url, init) => {
      return proxyFetchOptions.fetch(url, init) as Promise<Response>
    }
  }

  return fetch
}

export function generateClientRequestId(): string {
  return randomUUID()
}
