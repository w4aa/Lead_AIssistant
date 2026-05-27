const GATEWAY_URL = process.env.LITELLM_BASE_URL || "http://localhost:4000";
const GATEWAY_KEY = process.env.LITELLM_API_KEY || "";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMRequestOptions {
  model?: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: "json_object" };
  tenant_api_key?: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export async function callLLM(options: LLMRequestOptions): Promise<LLMResponse> {
  const {
    model = process.env.DEFAULT_LLM_MODEL || "gpt-4o-mini",
    messages,
    temperature = 0.3,
    max_tokens = 4096,
    response_format,
    tenant_api_key,
  } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (tenant_api_key) {
    headers["Authorization"] = `Bearer ${tenant_api_key}`;
  } else if (GATEWAY_KEY) {
    headers["Authorization"] = `Bearer ${GATEWAY_KEY}`;
  }

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature,
    max_tokens,
  };

  if (response_format) {
    body.response_format = response_format;
  }

  const res = await fetch(`${GATEWAY_URL}/v1/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LLM gateway error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const choice = data.choices?.[0];

  return {
    content: choice?.message?.content || "",
    model: data.model || model,
    usage: data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  };
}

export async function callLLMJSON<T>(options: LLMRequestOptions): Promise<T> {
  const response = await callLLM({
    ...options,
    response_format: { type: "json_object" },
  });

  return JSON.parse(response.content) as T;
}
