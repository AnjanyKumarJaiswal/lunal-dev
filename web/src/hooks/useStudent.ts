import { useReverification, useUser } from '@clerk/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BILLING_KEY } from '@/hooks/useBilling'
import api from '@/lib/api'

export interface Student {
  /** Their free year's end, while it runs. */
  until: string | null
  /** They can ask for a free year now. */
  canApply: boolean
  /** A school email is enough (the first year); else a document. */
  emailAllowed: boolean
  /** Documents can be uploaded on this server. */
  uploadsEnabled: boolean
  /** Their last request. */
  latest: {
    method: 'EMAIL' | 'DOCUMENT'
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED'
    school: string
    /** Why it was turned down. */
    reason: string | null
    createdAt: string
  } | null
}

const STUDENT_KEY = ['student'] as const

export const useStudent = (enabled = true) =>
  useQuery({ queryKey: STUDENT_KEY, enabled, queryFn: async () => (await api.get('/student')).data.data as Student })

/** Takes the new status, and reads the plan again: a free year may have started. */
const useSaved = () => {
  const queryClient = useQueryClient()
  return (student: Student) => {
    queryClient.setQueryData(STUDENT_KEY, student)
    return queryClient.invalidateQueries({ queryKey: BILLING_KEY })
  }
}

/**
 * The school email, verified by Clerk: `send` adds it to their account and
 * emails a code (or says it's verified already), `verify` takes the code and
 * starts the free year.
 */
export const useSchoolEmail = () => {
  const { user } = useUser()
  const saved = useSaved()
  // Clerk may ask them to confirm it's them before the account changes.
  const add = useReverification((email: string) => user!.createEmailAddress({ email }))
  const find = (email: string) => user?.emailAddresses.find((entry) => entry.emailAddress.toLowerCase() === email.toLowerCase())
  const start = async (email: string) => (await api.post('/student/email', { email })).data.data as Student

  const send = useMutation({
    mutationFn: async (email: string) => {
      if (!user) throw new Error('Your account is still loading. Try again.')
      await api.post('/student/email/check', { email })
      const address = find(email) ?? (await add(email))
      if (!address) throw new Error("Couldn't add that email.")
      if (address.verification.status === 'verified') return start(email)
      await address.prepareVerification({ strategy: 'email_code' })
      return null
    },
    onSuccess: (student) => (student ? saved(student) : undefined),
  })

  const verify = useMutation({
    mutationFn: async ({ email, code }: { email: string; code: string }) => {
      await user?.reload()
      const address = find(email)
      if (!address) throw new Error('Send the code again.')
      // Already verified when only the last step failed before.
      if (address.verification.status !== 'verified') await address.attemptVerification({ code })
      return start(email)
    },
    onSuccess: saved,
  })

  return { send, verify }
}

export const useSubmitDocument = () => {
  const saved = useSaved()
  return useMutation({
    mutationFn: async ({ school, file }: { school: string; file: File }) =>
      (
        await api.post('/student/document', file, {
          params: { school },
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          timeout: 60_000,
        })
      ).data.data as Student,
    onSuccess: saved,
  })
}
