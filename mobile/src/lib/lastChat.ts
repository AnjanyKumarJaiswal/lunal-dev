import { storage } from '@/lib/storage'

/** The chat a task was left on, so opening it again shows the same one. */
const key = (taskId: string) => `lunal.chat.${taskId}`

export const lastChat = (taskId: string) => storage.get(key(taskId))
export const rememberChat = (taskId: string, chatId: string) => storage.set(key(taskId), chatId)
export const forgetChat = (taskId: string) => storage.set(key(taskId), null)
