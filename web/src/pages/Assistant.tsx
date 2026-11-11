import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Loader2, SendHorizontal } from 'lucide-react'
import { api, ApiError } from '../api/client'
import { Button, PageHeader, cx } from '../components/ui'

interface Message {
  role: 'user' | 'assistant' | 'error'
  text: string
}

const EXAMPLES = [
  'What is the current drift status?',
  'Why was the challenger rejected?',
  'Which dataset was run 13?',
  'Which features drifted most recently?',
]

// Kept outside the component so the conversation survives a tab change
let savedMessages: Message[] = []

export function Assistant() {
  const [messages, setMessages] = useState<Message[]>(savedMessages)
  const [question, setQuestion] = useState('')
  const end = useRef<HTMLDivElement>(null)

  const ask = useMutation({
    mutationFn: (text: string) => api.ask(text),
    onSuccess: (data) => add({ role: 'assistant', text: data.answer }),
    onError: (error) =>
      add({
        role: 'error',
        text:
          error instanceof ApiError && error.kind === 'offline'
            ? 'The backend is not reachable right now.'
            : 'The assistant could not answer right now. Try again.',
      }),
  })

  function add(message: Message) {
    setMessages((current) => {
      savedMessages = [...current, message]
      return savedMessages
    })
  }

  function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || ask.isPending) return
    add({ role: 'user', text: trimmed })
    setQuestion('')
    ask.mutate(trimmed)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    send(question)
  }

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, ask.isPending])

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Assistant"
        subtitle="Ask about drift, monitoring runs or retraining. Answers come only from the recorded monitoring runs and retraining events."
      />

      <div className="rounded-md border border-line bg-surface">
        <div className="min-h-[340px] space-y-4 px-5 py-5">
          {messages.length === 0 && (
            <div>
              <p className="text-muted">Try one of these:</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => send(example)}
                    className="rounded-full border border-line bg-page px-3.5 py-1.5 text-[13px] font-medium hover:border-accent hover:text-accent-strong"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={cx('flex', message.role === 'user' && 'justify-end')}>
              <div
                className={cx(
                  'max-w-[78%] whitespace-pre-wrap rounded-md px-4 py-2.5 text-[14px] leading-relaxed',
                  message.role === 'user' && 'bg-accent text-white',
                  message.role === 'assistant' && 'border border-line bg-page',
                  message.role === 'error' && 'border border-serious/25 bg-serious-soft text-serious',
                )}
              >
                {message.text}
              </div>
            </div>
          ))}

          {ask.isPending && (
            <div className="flex items-center gap-2 text-muted" role="status">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Retrieving context and writing an answer
            </div>
          )}
          <div ref={end} />
        </div>

        <form onSubmit={submit} className="flex gap-2 border-t border-line p-3">
          <input
            className="input mt-0 flex-1"
            value={question}
            placeholder="Ask about drift, monitoring runs or retraining"
            aria-label="Your question"
            onChange={(event) => setQuestion(event.target.value)}
          />
          <Button type="submit" disabled={!question.trim() || ask.isPending}>
            <SendHorizontal className="size-3.5" aria-hidden /> Ask
          </Button>
        </form>
      </div>
    </div>
  )
}
