import { useMutation } from '@tanstack/react-query'
import api from '@/lib/api'

export type FeedbackKind = 'FEEDBACK' | 'BUG'

/** Sends feedback or a bug report, with the page it came from. */
export const useSendFeedback = () =>
  useMutation({
    mutationFn: async (input: { kind: FeedbackKind; message: string }) =>
      api.post('/feedback', { ...input, page: window.location.pathname }),
  })
