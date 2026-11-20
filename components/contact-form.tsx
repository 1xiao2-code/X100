"use client"

import { useState } from 'react'
import { useForm, ValidationError } from '@formspree/react'
import { ContactFormData } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ContactFormProps {
  className?: string
}

export function ContactForm({ className }: ContactFormProps) {
  const [state, handleSubmit] = useForm("xxxxxxxx") // Replace with your Formspree project ID
  const [success, setSuccess] = useState(false)

  const handleSuccess = () => {
    setSuccess(true)
  }

  if (state.succeeded) {
    return (
      <div className="rounded-md bg-green-50 p-4 text-sm text-green-700">
        收到了，谢谢你的来信，我会尽快回复。
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-6', className)}>
      {state.errors && state.errors.length > 0 && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">
          {state.errors.map((error) => (
            <p key={error.field}>{error.message}</p>
          ))}
        </div>
      )}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-inherit">
          称呼
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          className="mt-1 block w-full border border-border bg-card text-foreground px-3 py-2 shadow-sm focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
        />
      </div>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-inherit">
          邮箱
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          className="mt-1 block w-full border border-border bg-card text-foreground px-3 py-2 shadow-sm focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
        />
        <ValidationError 
          prefix="邮箱" 
          field="email"
          errors={state.errors}
        />
      </div>
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-inherit">
          想说的话
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={4}
          className="mt-1 block w-full border border-border bg-card text-foreground px-3 py-2 shadow-sm focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon"
        />
        <ValidationError 
          prefix="内容" 
          field="message"
          errors={state.errors}
        />
      </div>
      <div>
        <button
          type="submit"
          disabled={state.submitting}
          className={cn(
            'w-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[0_0_14px_-2px_hsl(var(--neon)/0.6)] hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            state.submitting && 'cursor-not-allowed opacity-50'
          )}
        >
          {state.submitting ? '发送中…' : '发送'}
        </button>
      </div>
    </form>
  )
}
